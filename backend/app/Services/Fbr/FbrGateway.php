<?php

namespace App\Services\Fbr;

interface FbrGateway
{
    /** Checks the invoice with FBR without recording it (validateinvoicedata). */
    public function validate(array $payload): FbrResult;

    /** Reports the invoice to FBR (postinvoicedata). On success FBR returns its own invoice number. */
    public function submit(array $payload): FbrResult;
}
