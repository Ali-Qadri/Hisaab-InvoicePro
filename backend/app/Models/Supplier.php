<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
final class Supplier extends Model {
 use HasUuids;
 protected $fillable=['tenant_id','name','ntn','strn','email','phone','address','city','country','is_active'];
 protected $casts=['is_active'=>'boolean'];
}
