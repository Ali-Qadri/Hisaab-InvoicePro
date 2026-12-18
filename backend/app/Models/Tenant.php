<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

final class Tenant extends Model
{
    use HasUuids;

    protected $fillable = [
        'legal_name', 'display_name', 'ntn', 'strn', 'email', 'phone', 'status',
        'province', 'business_type', 'industry', 'website', 'address', 'city',
    ];

    protected $hidden = ['settings', 'fbr_token'];

    protected $casts = [
        'fbr_token' => 'encrypted',
        'fbr_auto_submit' => 'boolean',
    ];

    public function users()
    {
        return $this->hasMany(User::class);
    }
}
