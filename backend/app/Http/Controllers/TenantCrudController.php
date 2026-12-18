<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Generic tenant-scoped CRUD. Every query is filtered by the authenticated user's tenant.
 * "Delete" deactivates the record so historical invoices keep their references.
 */
abstract class TenantCrudController extends Controller
{
    /** @return class-string<Model> */
    abstract protected function model(): string;

    abstract protected function rules(bool $creating): array;

    /** Columns searched by ?search= */
    protected function searchable(): array
    {
        return ['name'];
    }

    protected function query(Request $request)
    {
        $model = $this->model();

        return $model::query()->where('tenant_id', $request->attributes->get('tenant_id'));
    }

    public function index(Request $request): JsonResponse
    {
        $q = $this->query($request);
        if ($search = trim((string) $request->query('search', ''))) {
            $q->where(function ($w) use ($search) {
                foreach ($this->searchable() as $col) {
                    $w->orWhere($col, 'like', '%'.$search.'%');
                }
            });
        }
        $status = $request->query('status', 'active');
        if ($status === 'active') {
            $q->where('is_active', true);
        } elseif ($status === 'inactive') {
            $q->where('is_active', false);
        }
        $perPage = min(100, max(1, (int) $request->query('per_page', 25)));

        return response()->json($q->orderBy('name')->paginate($perPage));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate($this->rules(true));
        $data['tenant_id'] = $request->attributes->get('tenant_id');
        $model = $this->model();
        $record = $model::create($data);
        AuditLog::record($request, strtolower(class_basename($model)).'.created', $record);

        return response()->json($record->fresh(), 201);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        return response()->json($this->query($request)->findOrFail($id));
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $record = $this->query($request)->findOrFail($id);
        $record->update($request->validate($this->rules(false)));
        AuditLog::record($request, strtolower(class_basename($record)).'.updated', $record);

        return response()->json($record->fresh());
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        $record = $this->query($request)->findOrFail($id);
        $record->update(['is_active' => false]);
        AuditLog::record($request, strtolower(class_basename($record)).'.deactivated', $record);

        return response()->json(['message' => 'Deactivated.']);
    }

    /** Shared Pakistani tax-ID rules. NTN: 7 digits + check digit, or a 13-digit CNIC for individuals. */
    protected function ntnRule(): array
    {
        return ['nullable', 'string', 'regex:/^(\d{7}-?\d|\d{5}-?\d{7}-?\d)$/'];
    }

    protected function strnRule(): array
    {
        return ['nullable', 'string', 'regex:/^(\d[\s-]?){13}$/'];
    }

    protected function phoneRule(): array
    {
        return ['nullable', 'string', 'max:20', 'regex:/^\+?[0-9\s\-]{7,20}$/'];
    }
}
