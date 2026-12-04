<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Institution;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TenantController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->role === 'participant') {
            return response()->json(['message' => 'Anda tidak memiliki akses.'], 403);
        }

        $query = Institution::query()->orderBy('name');

        if ($user->isInstitutionAdmin()) {
            $query->where('id', $user->institution_id);
        }

        $tenants = $query->get()->map(fn (Institution $inst) => $this->formatTenant($inst));

        return response()->json([
            'data' => [
                'tenants' => $tenants,
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $this->authorizeOwner($request);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255', 'unique:institutions,name'],
            'phone' => ['nullable', 'string', 'max:30'],
        ]);

        $institution = Institution::create([
            'name' => trim($validated['name']),
            'phone' => isset($validated['phone']) ? trim($validated['phone']) : null,
            'type' => 'external',
            'status' => 'active',
        ]);

        return response()->json([
            'data' => $this->formatTenant($institution),
        ], 201);
    }

    public function update(Request $request, Institution $tenant): JsonResponse
    {
        $this->authorizeOwner($request);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255', 'unique:institutions,name,' . $tenant->id],
            'phone' => ['nullable', 'string', 'max:30'],
        ]);

        $tenant->update([
            'name' => trim($validated['name']),
            'phone' => isset($validated['phone']) ? trim($validated['phone']) : null,
        ]);

        return response()->json([
            'data' => $this->formatTenant($tenant),
        ]);
    }

    public function updateStatus(Request $request, Institution $tenant): JsonResponse
    {
        $this->authorizeOwner($request);

        $validated = $request->validate([
            'status' => ['required', 'in:active,inactive'],
        ]);

        $tenant->update(['status' => $validated['status']]);

        return response()->json([
            'data' => $this->formatTenant($tenant),
        ]);
    }

    public function storeAdmin(Request $request, Institution $tenant): JsonResponse
    {
        $this->authorizeOwner($request);

        if ($tenant->status !== 'active') {
            return response()->json(['message' => 'Tenant tidak aktif.'], 422);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8'],
        ]);

        $admin = User::create([
            'institution_id' => $tenant->id,
            'name' => trim($validated['name']),
            'email' => strtolower(trim($validated['email'])),
            'password' => $validated['password'],
            'role' => 'admin_external',
            'active' => true,
        ]);

        return response()->json([
            'data' => [
                'id' => (string) $admin->id,
                'name' => $admin->name,
                'email' => $admin->email,
                'role' => $admin->role,
                'institutionId' => (string) $tenant->id,
            ],
        ], 201);
    }

    private function authorizeOwner(Request $request): void
    {
        abort_unless(in_array($request->user()->role, ['owner', 'admin'], true), 403, 'Akses ditolak.');
    }

    private function formatTenant(Institution $inst): array
    {
        return [
            'id' => (string) $inst->id,
            'name' => $inst->name,
            'phone' => $inst->phone,
            'type' => $inst->type,
            'status' => $inst->status,
            'created_at' => $inst->created_at?->toISOString(),
        ];
    }
}