<?php

namespace App\Http\Controllers;

use App\Mail\AccountNoticeMail;
use App\Models\AuditLog;
use App\Models\Tenant;
use App\Models\User;
use App\Services\AccountNotices;
use App\Services\EmailVerification;
use App\Services\OneTimeCodes;
use App\Services\SecurityAlerts;
use App\Services\TwoFactorLogin;
use App\Support\DeviceName;
use App\Support\PasswordRules;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Throwable;

final class AuthController extends Controller
{
    public const PROVINCES = ['Sindh', 'Punjab', 'Khyber Pakhtunkhwa', 'Balochistan', 'Islamabad Capital Territory', 'Gilgit-Baltistan', 'Azad Jammu and Kashmir'];

    /** Effective date of the Terms and Privacy policy shown at signup; change it when they are revised. */
    public const TERMS_VERSION = '2026-12-08';

    public function register(Request $request): JsonResponse
    {
        $request->merge(['email' => Str::lower(trim((string) $request->input('email')))]);
        $data = $request->validate([
            'business_name' => ['required', 'string', 'max:190'],
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:190', 'unique:users,email'],
            'password' => ['required', 'string', 'confirmed', PasswordRules::rule()],
            'province' => ['required', 'in:'.implode(',', self::PROVINCES)],
            ...self::contactRules(),
            'terms' => ['accepted'],
        ], [
            'terms.accepted' => 'Please read and accept the Terms and conditions to continue.',
            'email.unique' => 'An account with this email already exists. Try logging in instead.',
            ...PasswordRules::messages(),
            ...self::CONTACT_MESSAGES,
        ]);

        [$tenant, $user] = DB::transaction(function () use ($data) {
            $tenant = Tenant::create([
                'legal_name' => $data['business_name'],
                'display_name' => $data['business_name'],
                'email' => $data['email'],
                // The owner's contact details start the business profile too; they can change either later.
                'phone' => $data['phone'],
                'city' => $data['city'],
                'address' => $data['address'],
                'province' => $data['province'],
                // A platform admin approves each new business before its features open up.
                'status' => 'pending',
            ]);
            $user = User::create([
                'tenant_id' => $tenant->id,
                'name' => $data['name'],
                'email' => $data['email'],
                'password' => $data['password'], // hashed by the model cast
                'role' => 'business_admin',
                'is_active' => true,
                'phone' => $data['phone'],
                'city' => $data['city'],
                'address' => $data['address'],
            ]);

            return [$tenant, $user];
        });

        AuditLog::create(['tenant_id' => $tenant->id, 'user_id' => $user->id, 'event' => 'account.registered', 'ip_address' => $request->ip()]);
        // Evidence of acceptance: who, when (created_at), from where, and which version of the Terms.
        AuditLog::create([
            'tenant_id' => $tenant->id,
            'user_id' => $user->id,
            'event' => 'terms.accepted',
            'metadata' => ['terms_version' => self::TERMS_VERSION, 'privacy_version' => self::TERMS_VERSION],
            'ip_address' => $request->ip(),
        ]);

        // A mail-server problem must not lose the signup: the user can ask for the code again.
        try {
            $this->verification->send($user);
        } catch (Throwable $e) {
            report($e);
        }
        $this->notices->toTenant($tenant, fn (User $u) => AccountNoticeMail::received($u->name, $tenant->legal_name), [$user]);
        $this->notices->newSignupToAdmins($tenant, $user);

        return response()->json([
            'message' => 'Account created.',
            'token' => $user->createToken(DeviceName::from($request->userAgent()))->plainTextToken,
            'user' => $this->userPayload($user->fresh('tenant')),
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'email'], 'password' => ['required', 'string']]);
        $user = User::with('tenant')->where('email', Str::lower(trim($data['email'])))->first();

        if (! $user || ! Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages(['email' => ['The email or password is incorrect.']]);
        }
        if (! $user->is_active) {
            throw ValidationException::withMessages(['email' => ['This account has been deactivated. Contact your business administrator.']]);
        }
        if ($user->tenant && $user->tenant->status === 'suspended') {
            throw ValidationException::withMessages(['email' => ['This business workspace is suspended. Please contact support.']]);
        }

        if ($user->two_factor_enabled) {
            try {
                $challenge = $this->twoFactor->start($user);
            } catch (Throwable $e) {
                report($e);

                return response()->json(['message' => 'We couldn’t send your sign-in code just now. Please try again in a few minutes.'], 503);
            }

            return response()->json([
                'two_factor' => true,
                'challenge' => $challenge,
                'email' => TwoFactorLogin::maskEmail($user->email),
                'retry_after' => $this->codes->cooldown($user, OneTimeCodes::LOGIN),
            ]);
        }

        return response()->json([
            'token' => $user->createToken(DeviceName::from($request->userAgent()))->plainTextToken,
            'user' => $this->userPayload($user),
        ]);
    }

    /** For other controllers that hand back the signed-in user. */
    public static function payloadFor(User $user): array
    {
        return self::userPayload($user);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();

        return response()->json(['message' => 'Signed out.']);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(['user' => $this->userPayload($request->user()->load('tenant'))]);
    }

    public function changePassword(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        // Prove it's you with the current password, or (if forgotten) a reset code sent to your email.
        if ($request->filled('code')) {
            $request->merge(['code' => preg_replace('/\D/', '', (string) $request->input('code'))]);
        }
        $request->validate([
            'current_password' => ['required_without:code', 'nullable', 'string'],
            'code' => ['required_without:current_password', 'nullable', 'digits:6'],
            'password' => ['required', 'string', 'confirmed', 'different:current_password', PasswordRules::rule()],
        ], [
            'password.different' => 'Your new password must be different from your current one.',
            ...PasswordRules::messages(),
            'current_password.required_without' => 'Enter your current password.',
            'code.required_without' => 'Enter the 6-digit code from the email.',
            'code.digits' => 'The code has 6 digits.',
        ]);

        if ($request->filled('current_password')) {
            if (! Hash::check($request->input('current_password'), $user->password)) {
                throw ValidationException::withMessages(['current_password' => ['Your current password is incorrect.']]);
            }
        } else {
            $this->codes->check($user, OneTimeCodes::RESET_PASSWORD, $request->input('code'));
        }

        $user->password = $request->input('password'); // hashed by the model cast
        $user->save();

        // Sign out every other device; keep the session that made the change.
        $currentId = $user->currentAccessToken()?->id;
        $user->tokens()->when($currentId, fn ($q) => $q->where('id', '!=', $currentId))->delete();

        AuditLog::create(['tenant_id' => $user->tenant_id, 'user_id' => $user->id, 'event' => 'account.password_changed', 'ip_address' => $request->ip()]);
        app(SecurityAlerts::class)->send($user, SecurityAlerts::PASSWORD_CHANGED, $request);

        return response()->json(['message' => 'Password updated. Other devices have been signed out.']);
    }

    public function __construct(
        private readonly EmailVerification $verification,
        private readonly OneTimeCodes $codes,
        private readonly TwoFactorLogin $twoFactor,
        private readonly AccountNotices $notices,
    ) {
    }

    public function sendVerificationCode(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        if ($user->email_verified_at) {
            return response()->json(['message' => 'Your email is already verified.', 'user' => $this->userPayload($user->load('tenant'))]);
        }
        if ($wait = $this->verification->cooldown($user)) {
            return response()->json(['message' => "Please wait {$wait} seconds before asking for another code.", 'retry_after' => $wait], 429);
        }
        try {
            $this->verification->send($user);
        } catch (Throwable $e) {
            report($e);

            return response()->json(['message' => 'We couldn’t send the email just now. Please try again in a few minutes.'], 503);
        }

        return response()->json(['message' => "We sent a new code to {$user->email}.", 'retry_after' => EmailVerification::RESEND_SECONDS]);
    }

    public function verifyEmail(Request $request): JsonResponse
    {
        $request->merge(['code' => preg_replace('/\D/', '', (string) $request->input('code'))]);
        $request->validate(['code' => ['required', 'digits:6']], ['code.required' => 'Enter the 6-digit code from the email.', 'code.digits' => 'The code has 6 digits.']);

        /** @var User $user */
        $user = $request->user();
        if (! $user->email_verified_at) {
            $this->verification->verify($user, $request->input('code'));
            AuditLog::create(['tenant_id' => $user->tenant_id, 'user_id' => $user->id, 'event' => 'account.email_verified', 'ip_address' => $request->ip()]);
        }

        return response()->json(['message' => 'Email verified.', 'user' => $this->userPayload($user->load('tenant'))]);
    }

    /** Phone, city and address: required at signup and whenever the user saves their details. */
    private static function contactRules(): array
    {
        return [
            'phone' => ['required', 'string', 'max:20', 'regex:/^\+?[0-9\s\-]{7,20}$/'],
            'city' => ['required', 'string', 'max:100'],
            'address' => ['required', 'string', 'max:500'],
        ];
    }

    private const CONTACT_MESSAGES = [
        'phone.required' => 'Enter a phone number we can reach you on.',
        'phone.regex' => 'Enter a valid phone number, e.g. +92 300 1234567.',
        'city.required' => 'Enter your city.',
        'address.required' => 'Enter your address.',
    ];

    /** Lets a user update their own name and contact details. Email changes aren't offered: the address is verified. */
    public function updateProfile(Request $request): JsonResponse
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:120'], ...self::contactRules()], self::CONTACT_MESSAGES);
        $data = array_map(fn ($v) => trim(preg_replace('/\s+/', ' ', (string) $v)), $data);
        $user = $request->user();
        $user->update($data);
        AuditLog::create(['tenant_id' => $user->tenant_id, 'user_id' => $user->id, 'event' => 'account.profile_updated', 'ip_address' => $request->ip()]);

        return response()->json(['message' => 'Your details are saved.', 'user' => $this->userPayload($user->load('tenant'))]);
    }

    public const AVATAR_MAX_BYTES = 200 * 1024;

    public function updatePhoto(Request $request): JsonResponse
    {
        $request->validate(['photo' => ['required', 'string']]);
        $photo = (string) $request->input('photo');

        if (! preg_match('#^data:image/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$#', $photo, $m)) {
            throw ValidationException::withMessages(['photo' => ['Upload a JPG, PNG or WebP image.']]);
        }
        $bytes = base64_decode($m[2], true);
        if ($bytes === false || strlen($bytes) > self::AVATAR_MAX_BYTES) {
            throw ValidationException::withMessages(['photo' => ['This photo is too large. Choose a smaller image.']]);
        }
        $info = @getimagesizefromstring($bytes);
        if (! $info || $info['mime'] !== 'image/'.$m[1] || $info[0] > 1024 || $info[1] > 1024) {
            throw ValidationException::withMessages(['photo' => ['We couldn’t read this image. Try a different photo.']]);
        }

        /** @var User $user */
        $user = $request->user();
        $user->avatar = $photo;
        $user->save();
        AuditLog::create(['tenant_id' => $user->tenant_id, 'user_id' => $user->id, 'event' => 'account.photo_updated', 'ip_address' => $request->ip()]);

        return response()->json(['message' => 'Photo updated.', 'user' => $this->userPayload($user->load('tenant'))]);
    }

    public function deletePhoto(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $user->avatar = null;
        $user->save();
        AuditLog::create(['tenant_id' => $user->tenant_id, 'user_id' => $user->id, 'event' => 'account.photo_removed', 'ip_address' => $request->ip()]);

        return response()->json(['message' => 'Photo removed.', 'user' => $this->userPayload($user->load('tenant'))]);
    }

    private static function userPayload(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'city' => $user->city,
            'address' => $user->address,
            'role' => $user->role,
            'avatar' => $user->avatar,
            'email_verified' => $user->email_verified_at !== null,
            'two_factor_enabled' => (bool) $user->two_factor_enabled,
            'tenant' => $user->tenant ? [
                'id' => $user->tenant->id,
                'name' => $user->tenant->display_name ?: $user->tenant->legal_name,
                'status' => $user->tenant->status,
                'province' => $user->tenant->province,
            ] : null,
        ];
    }
}
