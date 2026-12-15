<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'string'],
            'password' => ['required', 'string'],
        ]);

        $user = User::with(['institution', 'academicProgram'])
            ->whereRaw('LOWER(email) = ?', [strtolower(trim($credentials['email']))])
            ->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            return response()->json([
                'message' => 'Email/nomor induk atau kata sandi salah.',
            ], 401);
        }

        if (! $user->active || ($user->institution && $user->institution->status !== 'active')) {
            return response()->json([
                'message' => 'Akun atau institusi Anda sedang tidak aktif.',
            ], 403);
        }

        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'data' => [
                'token' => $token,
                'user' => $this->formatUser($user),
            ],
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user()->load(['institution', 'academicProgram']);

        return response()->json([
            'data' => $this->formatUser($user),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json([
            'message' => 'Logout berhasil.',
        ]);
    }

    public function changePassword(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'string', 'email'],
            'current_password' => ['required', 'string'],
            'new_password' => ['required', 'string', 'min:8', 'confirmed', 'different:current_password'],
        ], [
            'email.required' => 'Email akun wajib diisi.',
            'email.email' => 'Format email tidak valid.',
            'current_password.required' => 'Kata sandi lama wajib diisi.',
            'new_password.required' => 'Kata sandi baru wajib diisi.',
            'new_password.min' => 'Kata sandi baru minimal 8 karakter.',
            'new_password.confirmed' => 'Konfirmasi kata sandi baru tidak cocok.',
            'new_password.different' => 'Kata sandi baru harus berbeda dari kata sandi lama.',
        ]);

        $user = User::with('institution')
            ->whereRaw('LOWER(email) = ?', [strtolower(trim($data['email']))])
            ->first();

        if (! $user || ! Hash::check($data['current_password'], $user->password)) {
            return response()->json([
                'message' => 'Email atau kata sandi lama tidak sesuai.',
            ], 422);
        }

        if (! $user->active || ($user->institution && $user->institution->status !== 'active')) {
            return response()->json([
                'message' => 'Akun atau institusi Anda sedang tidak aktif.',
            ], 403);
        }

        $user->forceFill([
            'password' => $data['new_password'],
        ])->save();

        // Revoke token aktif sebelumnya agar akun masuk ulang dengan kata sandi baru
        $user->tokens()->delete();

        return response()->json([
            'message' => 'Kata sandi berhasil diperbarui. Silakan masuk menggunakan kata sandi baru.',
            'data' => [
                'email' => $user->email,
            ],
        ]);
    }

    private function formatUser(User $user): array
    {
        return [
            'id' => (string) $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'institutionId' => $user->institution_id ? (string) $user->institution_id : null,
            'company' => $user->institution?->name,
            'academicProgramId' => $user->academic_program_id ? (string) $user->academic_program_id : null,
            'academicProgramName' => $user->academicProgram?->name,
        ];
    }
}
