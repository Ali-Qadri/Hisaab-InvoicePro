<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Profile photo. Stored as a small data URL (the browser crops and resizes it to a
 * 256px square before upload), so no file storage or public disk is needed.
 */
return new class extends Migration {
    public function up(): void
    {
        Schema::table('users', function (Blueprint $t) {
            // mediumText: MySQL's TEXT stops at 64 KB, and the API accepts photos up to 200 KB (~270 KB as base64).
            $t->mediumText('avatar')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $t) {
            $t->dropColumn('avatar');
        });
    }
};
