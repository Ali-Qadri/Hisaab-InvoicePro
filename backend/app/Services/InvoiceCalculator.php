<?php

namespace App\Services;

use InvalidArgumentException;

/**
 * Server-side invoice maths in integer paisa to avoid floating-point drift.
 */
final class InvoiceCalculator
{
    public function line(array $item): array
    {
        $qty = (float) $item['quantity'];
        $price = (float) $item['unit_price'];
        $rate = (float) $item['tax_rate'];
        if ($qty <= 0 || $price < 0 || $rate < 0 || $rate > 100) {
            throw new InvalidArgumentException('Invalid invoice line');
        }
        $base = (int) round($qty * $price * 100);
        $tax = (int) round($base * $rate / 100);

        return [
            'line_subtotal' => $this->money($base),
            'tax_amount' => $this->money($tax),
            'line_total' => $this->money($base + $tax),
        ];
    }

    public function totals(array $items): array
    {
        $base = 0;
        $tax = 0;
        foreach ($items as $item) {
            $line = $this->line($item);
            $base += (int) round((float) $line['line_subtotal'] * 100);
            $tax += (int) round((float) $line['tax_amount'] * 100);
        }

        return [
            'subtotal' => $this->money($base),
            'tax_total' => $this->money($tax),
            'grand_total' => $this->money($base + $tax),
        ];
    }

    private function money(int $paisa): string
    {
        return number_format($paisa / 100, 2, '.', '');
    }
}
