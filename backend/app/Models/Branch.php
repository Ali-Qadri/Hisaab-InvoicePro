<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
final class Branch extends Model {
 use HasUuids;
 protected $fillable=['tenant_id','name','branch_code','address','city','phone','is_active'];
 protected $casts=['is_active'=>'boolean'];
}
