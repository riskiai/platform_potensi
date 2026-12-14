<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Institution;
use App\Models\InstitutionRegistration;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ParticipantController extends Controller
{
    public function index(Request $request, Institution $institution): JsonResponse
    {
        $this->authorizeAdmin($request, $institution);

        $participants = User::where('institution_id', $institution->id)
            ->where('role', 'participant')
            ->orderBy('name')
            ->get()
            ->map(fn (User $u) => $this->formatParticipant($u, $institution));

        return response()->json(['data' => $participants]);
    }

    public function store(Request $request, Institution $institution): JsonResponse
    {
        $this->authorizeAdmin($request, $institution);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:30'],
            'position' => ['nullable', 'string', 'max:100'],
        ], [
            'email.unique' => 'Email sudah digunakan oleh pengguna lain.',
        ]);

        $email = strtolower(trim($validated['email']));
        $reservedInReg = InstitutionRegistration::where('status', '!=', 'rejected')
            ->whereRaw('LOWER(admin_email) = ?', [$email])
            ->exists();

        if ($reservedInReg) {
            return response()->json(['message' => 'Email sudah digunakan pada pengajuan institusi.'], 422);
        }

        $participant = User::create([
            'institution_id' => $institution->id,
            'name' => trim($validated['name']),
            'email' => $email,
            'password' => 'password',
            'role' => 'participant',
            'phone' => isset($validated['phone']) ? trim($validated['phone']) : null,
            'position' => isset($validated['position']) ? trim($validated['position']) : null,
            'active' => true,
        ]);

        return response()->json(['data' => $this->formatParticipant($participant, $institution)], 201);
    }

    public function update(Request $request, Institution $institution, User $participant): JsonResponse
    {
        $this->authorizeParticipant($request, $institution, $participant);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'required', 'email', 'max:255',
                Rule::unique('users', 'email')->ignore($participant->id),
            ],
            'phone' => ['nullable', 'string', 'max:30'],
            'position' => ['nullable', 'string', 'max:100'],
        ], [
            'email.unique' => 'Email sudah digunakan oleh pengguna lain.',
        ]);

        $email = strtolower(trim($validated['email']));
        $reservedInReg = InstitutionRegistration::where('status', '!=', 'rejected')
            ->whereRaw('LOWER(admin_email) = ?', [$email])
            ->exists();

        if ($reservedInReg) {
            return response()->json(['message' => 'Email sudah digunakan pada pengajuan institusi.'], 422);
        }

        $participant->update([
            'name' => trim($validated['name']),
            'email' => $email,
            'phone' => isset($validated['phone']) ? trim($validated['phone']) : null,
            'position' => isset($validated['position']) ? trim($validated['position']) : null,
        ]);

        return response()->json(['data' => $this->formatParticipant($participant, $institution)]);
    }

    public function setActive(Request $request, Institution $institution, User $participant): JsonResponse
    {
        $this->authorizeParticipant($request, $institution, $participant);

        $validated = $request->validate([
            'active' => ['required', 'boolean'],
        ]);

        $participant->update(['active' => $validated['active']]);

        return response()->json(['data' => $this->formatParticipant($participant, $institution)]);
    }

    private function authorizeAdmin(Request $request, Institution $institution): void
    {
        $user = $request->user();
        $allowed = $user->isOwner() || ($user->isInstitutionAdmin() && (int) $user->institution_id === (int) $institution->id);
        abort_unless($allowed, 403, 'Akses ditolak.');
    }

    private function authorizeParticipant(Request $request, Institution $institution, User $participant): void
    {
        $this->authorizeAdmin($request, $institution);
        abort_unless(
            (int) $participant->institution_id === (int) $institution->id && $participant->role === 'participant',
            404,
            'Peserta tidak ditemukan.'
        );
    }

    private function formatParticipant(User $user, Institution $institution): array
    {
        return [
            'id' => (string) $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone ?? '',
            'position' => $user->position ?? '',
            'institutionId' => (string) $institution->id,
            'institutionName' => $institution->name,
            'active' => (bool) $user->active,
        ];
    }
}
