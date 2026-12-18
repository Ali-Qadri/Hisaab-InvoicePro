<?php

namespace App\Services\Fbr;

/**
 * Fixed values from PRAL's DI API spec v1.12. The live lists (sale types, rates, UOMs, HS codes)
 * come from the reference APIs; these are the defaults used when building payloads.
 */
final class FbrCatalog
{
    public const ENVIRONMENTS = ['off', 'sandbox', 'production'];

    public const DEFAULT_GOODS = 'Goods at standard rate (default)';
    public const DEFAULT_SERVICES = 'Services';

    /** Sale type => sandbox scenario (spec section 9). Standard-rate goods depend on the buyer (SN001/SN002). */
    public const SALE_TYPES = [
        'Goods at standard rate (default)' => null,
        'Goods at Reduced Rate' => 'SN005',
        'Exempt Goods' => 'SN006',
        'Goods at zero-rate' => 'SN007',
        '3rd Schedule Goods' => 'SN008',
        'Goods (FED in ST Mode)' => 'SN017',
        'Services' => 'SN019',
        'Services (FED in ST Mode)' => 'SN018',
        'Telecommunication services' => 'SN010',
        'Processing/ Conversion of Goods' => 'SN016',
        'Mobile Phones' => 'SN015',
        'Electric Vehicle' => 'SN020',
        'Cement /Concrete Block' => 'SN021',
        'Potassium Chlorate' => 'SN022',
        'Goods as per SRO.297(|)/2023' => 'SN024',
        'Non-Adjustable Supplies' => 'SN025',
        'Steel Melting and re-rolling' => 'SN003',
        'Ship breaking' => 'SN004',
        'Toll Manufacturing' => 'SN011',
        'Petroleum Products' => 'SN012',
        'Electricity Supply to Retailers' => 'SN013',
        'Gas to CNG stations' => 'SN014',
        'CNG Sales' => 'SN023',
    ];

    public const BUSINESS_ACTIVITIES = ['Manufacturer', 'Importer', 'Distributor', 'Wholesaler', 'Exporter', 'Retailer', 'Service Provider', 'Other'];

    public const SECTORS = ['All Other Sectors', 'Steel', 'FMCG', 'Textile', 'Telecom', 'Petroleum', 'Electricity Distribution', 'Gas Distribution', 'Services', 'Automobile', 'CNG Stations', 'Pharmaceuticals', 'Wholesale / Retails'];

    /** Short units used in the app => FBR UOM description (reference API 5.6). Anything else is sent as typed. */
    public const UOM_ALIASES = [
        'pcs' => 'Numbers, pieces, units', 'pc' => 'Numbers, pieces, units', 'piece' => 'Numbers, pieces, units',
        'pieces' => 'Numbers, pieces, units', 'nos' => 'Numbers, pieces, units', 'no' => 'Numbers, pieces, units',
        'unit' => 'Numbers, pieces, units', 'units' => 'Numbers, pieces, units',
        'kg' => 'KG', 'kgs' => 'KG', 'sqm' => 'Square Metre', 'kwh' => 'KWH',
    ];

    public static function uom(?string $uom): string
    {
        $uom = trim((string) $uom);

        return self::UOM_ALIASES[strtolower($uom)] ?? $uom;
    }

    /** FBR wants a 7-digit NTN or a 13-digit CNIC. "1234567-8" (NTN with check digit) becomes "1234567". */
    public static function registrationNumber(?string $value): string
    {
        $digits = preg_replace('/\D/', '', (string) $value);

        return strlen($digits) === 8 ? substr($digits, 0, 7) : $digits;
    }

    /** 18 => "18%", 17.5 => "17.5%". */
    public static function rate(string|float $rate): string
    {
        return rtrim(rtrim(number_format((float) $rate, 4, '.', ''), '0'), '.').'%';
    }
}
