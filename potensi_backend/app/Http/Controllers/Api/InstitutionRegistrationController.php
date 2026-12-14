<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\InstitutionRegisteredMail;
use App\Mail\InstitutionReviewedMail;
use App\Models\Institution;
use App\Models\InstitutionRegistration;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Mail\Mailable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

class InstitutionRegistrationController extends Controller
{
    public function submit(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'institution.name' => ['required', 'string', 'max:255'],
            'institution.type' => ['required', 'in:universitas,institut,politeknik,sekolah_tinggi,akademi,lainnya'],
            'institution.code' => ['nullable', 'string', 'max:50'],
            'institution.email' => ['required', 'email', 'max:255'],
            'institution.phone' => ['required', 'string', 'max:30'],
            'institution.website' => ['nullable', 'url', 'max:255'],
            'institution.address' => ['required', 'string', 'max:1000'],
            'institution.city' => ['required', 'string', 'max:100'],
            'institution.province' => ['required', 'string', 'max:100'],
            'admin.fullName' => ['required', 'string', 'max:255'],
            'admin.position' => ['required', 'string', 'max:100'],
            'admin.email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'admin.phone' => ['required', 'string', 'max:30'],
        ]);

        $instName = trim($validated['institution']['name']);
        $adminEmail = strtolower(trim($validated['admin']['email']));

        $duplicate = InstitutionRegistration::where('status', '!=', 'rejected')
            ->where(function ($q) use ($instName, $adminEmail) {
                $q->whereRaw('LOWER(institution_name) = ?', [strtolower($instName)])
                    ->orWhereRaw('LOWER(admin_email) = ?', [$adminEmail]);
            })->exists();

        if ($duplicate || Institution::whereRaw('LOWER(name) = ?', [strtolower($instName)])->exists()) {
            return response()->json([
                'message' => 'Institusi atau email admin sudah pernah diajukan.',
            ], 422);
        }

        $now = now()->toISOString();
        $regNumber = 'REG-' . now()->format('Ymd') . '-' . strtoupper(Str::random(6));

        $record = InstitutionRegistration::create([
            'registration_number' => $regNumber,
            'institution_name' => $instName,
            'institution_type' => $validated['institution']['type'],
            'institution_code' => $validated['institution']['code'] ?? null,
            'institution_email' => strtolower(trim($validated['institution']['email'])),
            'institution_phone' => trim($validated['institution']['phone']),
            'institution_website' => $validated['institution']['website'] ?? null,
            'institution_address' => trim($validated['institution']['address']),
            'institution_city' => trim($validated['institution']['city']),
            'institution_province' => trim($validated['institution']['province']),
            'admin_full_name' => trim($validated['admin']['fullName']),
            'admin_position' => trim($validated['admin']['position']),
            'admin_email' => $adminEmail,
            'admin_phone' => trim($validated['admin']['phone']),
            'status' => 'pending',
            'timeline' => [
                ['status' => 'pending', 'at' => $now],
            ],
        ]);

        $emailSent = $this->sendRegistrationNotification($record);

        return response()->json([
            'data' => [
                'registrationNumber' => $record->registration_number,
                'submittedAt' => $record->created_at->toISOString(),
                'emailSent' => $emailSent,
            ],
        ], 201);
    }

    public function checkStatus(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'registrationNumber' => ['required', 'string'],
            'email' => ['required', 'email'],
        ]);

        $record = InstitutionRegistration::whereRaw('UPPER(registration_number) = ?', [strtoupper(trim($validated['registrationNumber']))])
            ->whereRaw('LOWER(admin_email) = ?', [strtolower(trim($validated['email']))])
            ->first();

        if (! $record) {
            return response()->json([
                'message' => 'Pengajuan tidak ditemukan. Periksa kembali nomor pengajuan dan email penanggung jawab.',
            ], 404);
        }

        return response()->json([
            'data' => [
                'registrationNumber' => $record->registration_number,
                'institutionName' => $record->institution_name,
                'status' => $record->status,
                'submittedAt' => $record->created_at->toISOString(),
                'note' => $record->note,
                'timeline' => $record->timeline,
            ],
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        abort_unless($request->user()->isOwner(), 403, 'Akses ditolak.');

        $items = InstitutionRegistration::latest()->get()->map(fn (InstitutionRegistration $row) => [
            'id' => $row->registration_number,
            'registrationNumber' => $row->registration_number,
            'institutionName' => $row->institution_name,
            'contactName' => $row->admin_full_name,
            'position' => $row->admin_position,
            'institutionType' => $row->institution_type,
            'email' => $row->admin_email,
            'phone' => $row->admin_phone,
            'city' => $row->institution_city,
            'province' => $row->institution_province,
            'submittedAt' => $row->created_at->toISOString(),
            'status' => $row->status,
            'note' => $row->note,
            'timeline' => $row->timeline,
        ]);

        return response()->json(['data' => $items]);
    }

    public function review(Request $request, string $registrationNumber): JsonResponse
    {
        abort_unless($request->user()->isOwner(), 403, 'Akses ditolak.');

        $validated = $request->validate([
            'status' => ['required', 'in:approved,rejected'],
            'note' => ['nullable', 'string', 'max:1000'],
        ]);

        if ($validated['status'] === 'rejected' && empty(trim($validated['note'] ?? ''))) {
            return response()->json(['message' => 'Isi alasan penolakan.'], 422);
        }

        $record = InstitutionRegistration::where('registration_number', $registrationNumber)->firstOrFail();

        if (! in_array($record->status, ['pending', 'in_review'], true)) {
            return response()->json(['message' => 'Pengajuan sudah diputuskan.'], 422);
        }

        $temporaryPassword = null;

        DB::transaction(function () use ($record, $validated, &$temporaryPassword) {
            $timeline = $record->timeline;
            $timeline[] = [
                'status' => $validated['status'],
                'at' => now()->toISOString(),
                ...(isset($validated['note']) ? ['note' => trim($validated['note'])] : []),
            ];

            $institutionId = null;

            if ($validated['status'] === 'approved') {
                $institution = Institution::create([
                    'name' => $record->institution_name,
                    'type' => 'external',
                    'institution_type' => $record->institution_type,
                    'code' => $record->institution_code,
                    'email' => $record->institution_email,
                    'phone' => $record->institution_phone,
                    'website' => $record->institution_website,
                    'address' => $record->institution_address,
                    'city' => $record->institution_city,
                    'province' => $record->institution_province,
                    'status' => 'active',
                ]);

                $institutionId = $institution->id;
                $temporaryPassword = Str::password(10, letters: true, numbers: true, symbols: false, spaces: false);

                User::create([
                    'institution_id' => $institution->id,
                    'name' => $record->admin_full_name,
                    'email' => $record->admin_email,
                    'password' => $temporaryPassword,
                    'role' => 'admin_external',
                    'position' => $record->admin_position,
                    'phone' => $record->admin_phone,
                    'active' => true,
                ]);
            }

            $record->update([
                'status' => $validated['status'],
                'note' => $validated['note'] ?? null,
                'timeline' => $timeline,
                'approved_institution_id' => $institutionId,
            ]);
        });

        $emailSent = $this->sendReviewNotification(
            $record->fresh(),
            $validated['status'],
            $temporaryPassword,
        );

        return response()->json([
            'message' => 'Keputusan pengajuan berhasil disimpan.',
            'data' => [
                'status' => $validated['status'],
                'emailSent' => $emailSent,
            ],
        ]);
    }

    private function sendRegistrationNotification(InstitutionRegistration $record): bool
    {
        $frontendUrl = rtrim((string) config('app.frontend_url', 'http://localhost:5180'), '/');

        return $this->sendMailSafely(
            $record,
            new InstitutionRegisteredMail(
                registration: $record,
                statusUrl: "{$frontendUrl}/status-registrasi",
            ),
            'institution_registered',
        );
    }

    private function sendReviewNotification(InstitutionRegistration $record, string $decision, ?string $temporaryPassword): bool
    {
        $frontendUrl = rtrim((string) config('app.frontend_url', 'http://localhost:5180'), '/');

        return $this->sendMailSafely(
            $record,
            new InstitutionReviewedMail(
                registration: $record,
                decision: $decision,
                temporaryPassword: $temporaryPassword,
                loginUrl: "{$frontendUrl}/login",
                statusUrl: "{$frontendUrl}/status-registrasi",
                registerUrl: "{$frontendUrl}/registrasi-institusi",
            ),
            "institution_{$decision}",
        );
    }

    private function sendMailSafely(InstitutionRegistration $record, Mailable $mailable, string $context): bool
    {
        try {
            $pendingMail = Mail::to($record->admin_email);

            if (
                ! empty($record->institution_email)
                && strtolower($record->institution_email) !== strtolower($record->admin_email)
            ) {
                $pendingMail->cc($record->institution_email);
            }

            $pendingMail->send($mailable);

            return true;
        } catch (\Throwable $e) {
            Log::warning("Gagal mengirim email notifikasi [{$context}] untuk {$record->registration_number}: {$e->getMessage()}", [
                'registration_number' => $record->registration_number,
                'admin_email' => $record->admin_email,
                'institution_email' => $record->institution_email,
            ]);

            return false;
        }
    }
}