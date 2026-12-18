<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
final class Product extends Model {
 use HasUuids;
 protected $fillable=['tenant_id','name','sku','hs_code','uom','sale_type','fbr_sale_type','description','unit_price','tax_rate','is_active'];
 protected $casts=['unit_price'=>'decimal:2','tax_rate'=>'decimal:2','is_active'=>'boolean'];
}
