<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Institution;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class InstitutionSettingsController extends Controller
{
    public function show(Request $request, Institution $institution): JsonResponse
    {
        $this->authorizeInstitution($request, $institution);

        return response()->json([
            'data' => [
                'email' => $institution->email ?? '',
                'phone' => $institution->phone ?? '',
                'website' => $institution->website ?? '',
            ],
        ]);
    }

    public function update(Request $request, Institution $institution): JsonResponse
    {
        $this->authorizeInstitution($request, $institution);

        $validated = $request->validate([
            'email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:25'],
            'website' => ['nullable', 'url', 'max:255'],
        ]);

        $institution->update([
            'email' => $validated['email'] ?? null,
            'phone' => $validated['phone'] ?? null,
            'website' => $validated['website'] ?? null,
        ]);

        return response()->json([
            'data' => [
                'email' => $institution->email ?? '',
                'phone' => $institution->phone ?? '',
                'website' => $institution->website ?? '',
            ],
        ]);
    }

    private function authorizeInstitution(Request $request, Institution $institution): void
    {
        $user = $request->user();
        $allowed = $user->isOwner() || ($user->isInstitutionAdmin() && (int) $user->institution_id === (int) $institution->id);
        abort_unless($allowed, 403, 'Akses ke institusi ini ditolak.');
    }
}