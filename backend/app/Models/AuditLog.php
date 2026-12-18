<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;

final class AuditLog extends Model
{
    use HasUuids;

    protected $fillable = ['tenant_id', 'user_id', 'event', 'subject_type', 'subject_id', 'metadata', 'ip_address'];

    protected $casts = ['metadata' => 'array'];

    public static function record(Request $request, string $event, ?Model $subject = null, array $metadata = []): void
    {
        self::create([
            'tenant_id' => $request->user()?->tenant_id,
            'user_id' => $request->user()?->id,
            'event' => $event,
            'subject_type' => $subject ? class_basename($subject) : null,
            'subject_id' => $subject?->getKey(),
            'metadata' => $metadata ?: null,
            'ip_address' => $request->ip(),
        ]);
    }
}
