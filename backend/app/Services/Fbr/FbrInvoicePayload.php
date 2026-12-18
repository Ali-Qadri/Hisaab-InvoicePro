<?php

namespace App\Services\Fbr;

use App\Models\Invoice;
use App\Models\Tenant;

/**
 * Builds the postinvoicedata / validateinvoicedata body (PRAL DI API v1.12, section 4.1)
 * and checks locally for the fields FBR rejects most often, so users get a clear message first.
 */
final class FbrInvoicePayload
{
    /** @return string[] Problems to fix before the invoice can go to FBR. Empty means ready. */
    public function problems(Invoice $invoice, Tenant $tenant): array
    {
        $p = [];
        $sellerNo = FbrCatalog::registrationNumber($tenant->ntn);
        if (! in_array(strlen($sellerNo), [7, 13], true)) {
            $p[] = 'Add your NTN (or CNIC) in Business profile.';
        }
        if (! $tenant->province) {
            $p[] = 'Choose your province in Business profile.';
        }
        if (! trim((string) $tenant->address)) {
            $p[] = 'Add your business address in Business profile.';
        }

        $c = $invoice->customer;
        if (! trim((string) $c?->address)) {
            $p[] = "Add an address for customer \"{$c?->name}\".";
        }
        if (! $c?->province) {
            $p[] = "Choose a province for customer \"{$c?->name}\".";
        }
        $buyerNo = FbrCatalog::registrationNumber($c?->ntn);
        if ($c?->registration_type === 'registered' && ! in_array(strlen($buyerNo), [7, 13], true)) {
            $p[] = "Customer \"{$c?->name}\" is marked sales-tax registered, so add their NTN or CNIC.";
        }
        if ($buyerNo !== '' && $buyerNo === $sellerNo) {
            $p[] = 'FBR does not allow invoices where the buyer and seller have the same NTN.';
        }

        foreach ($invoice->items as $i => $item) {
            $n = $i + 1;
            if (! trim((string) $item->hs_code)) {
                $p[] = "Line {$n}: add an HS code (PCT code for services).";
            }
            if (! trim((string) $item->uom)) {
                $p[] = "Line {$n}: add a unit of measure.";
            }
        }

        return $p;
    }

    public function build(Invoice $invoice, Tenant $tenant, string $environment): array
    {
        $c = $invoice->customer;
        $registered = $c->registration_type === 'registered';
        $items = $invoice->items->values();

        $payload = [
            'invoiceType' => 'Sale Invoice',
            'invoiceDate' => $invoice->issue_date->format('Y-m-d'),
            'sellerNTNCNIC' => FbrCatalog::registrationNumber($tenant->ntn),
            'sellerBusinessName' => $tenant->legal_name,
            'sellerProvince' => $tenant->province,
            'sellerAddress' => $this->oneLine($tenant->address, $tenant->city),
            'buyerNTNCNIC' => FbrCatalog::registrationNumber($c->ntn),
            'buyerBusinessName' => $c->name,
            'buyerProvince' => $c->province,
            'buyerAddress' => $this->oneLine($c->address, $c->city),
            'buyerRegistrationType' => $registered ? 'Registered' : 'Unregistered',
            'invoiceRefNo' => '',
        ];

        if ($environment === 'sandbox') {
            $payload['scenarioId'] = $this->scenario($items->first()?->fbr_sale_type, $registered);
        }

        $payload['items'] = $items->map(fn ($item) => [
            'hsCode' => trim((string) $item->hs_code),
            'productDescription' => $item->description,
            'rate' => FbrCatalog::rate($item->tax_rate),
            'uoM' => FbrCatalog::uom($item->uom),
            'quantity' => round((float) $item->quantity, 4),
            'totalValues' => round((float) $item->line_total, 2),
            'valueSalesExcludingST' => round((float) $item->line_subtotal, 2),
            'fixedNotifiedValueOrRetailPrice' => 0.00,
            'salesTaxApplicable' => round((float) $item->tax_amount, 2),
            'salesTaxWithheldAtSource' => 0.00,
            'extraTax' => 0.00,
            'furtherTax' => 0.00,
            'sroScheduleNo' => '',
            'fedPayable' => 0.00,
            'discount' => 0.00,
            'saleType' => $item->fbr_sale_type ?: FbrCatalog::DEFAULT_GOODS,
            'sroItemSerialNo' => '',
        ])->all();

        return $payload;
    }

    /** Sandbox only: PRAL requires a test scenario id (spec section 9). */
    private function scenario(?string $saleType, bool $registeredBuyer): string
    {
        $saleType = $saleType ?: FbrCatalog::DEFAULT_GOODS;

        return FbrCatalog::SALE_TYPES[$saleType] ?? ($registeredBuyer ? 'SN001' : 'SN002');
    }

    private function oneLine(?string $address, ?string $city): string
    {
        $line = trim(preg_replace('/\s+/', ' ', (string) $address));
        if ($city && stripos($line, $city) === false) {
            $line = trim($line.', '.$city, ', ');
        }

        return $line;
    }
}
