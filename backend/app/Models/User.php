<?php
namespace App\Models;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Laravel\Sanctum\HasApiTokens;
final class User extends Authenticatable {
 use HasApiTokens,HasUuids;
 protected $fillable=['tenant_id','name','email','password','role','is_active','phone','city','address'];
 protected $hidden=['password','remember_token'];
 protected function casts():array{return ['password'=>'hashed','is_active'=>'boolean','email_verified_at'=>'datetime','two_factor_enabled'=>'boolean'];}
 public function tenant(){return $this->belongsTo(Tenant::class);}
}
