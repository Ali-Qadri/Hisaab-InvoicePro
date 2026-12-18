<?php

// FBR Digital Invoicing via PRAL's gateway. Spec: "Technical Specification for DI API" v1.12 (PRAL, 24 Jul 2025).
return [
    'base_url' => env('FBR_DI_BASE_URL', 'https://gw.fbr.gov.pk'),
    'timeout' => (int) env('FBR_DI_TIMEOUT', 30),
    // Set to false to switch off FBR submission for every business on this server.
    'enabled' => filter_var(env('FBR_DI_ENABLED', true), FILTER_VALIDATE_BOOLEAN),
];
