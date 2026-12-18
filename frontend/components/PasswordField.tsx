'use client';

import { InputHTMLAttributes, useState } from 'react';

/** A password input with a show/hide button. Accepts every normal <input> prop except `type`. */
export function PasswordInput(props: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>) {
  const [visible, setVisible] = useState(false);
  return (
    <span className="pwField">
      <input {...props} type={visible ? 'text' : 'password'} autoCapitalize="none" spellCheck={false} />
      <button
        type="button"
        className="pwToggle"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        title={visible ? 'Hide password' : 'Show password'}
      >
        {visible ? (
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" /><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" /><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" /><path d="m1 1 22 22" /></svg>
        ) : (
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
        )}
      </button>
    </span>
  );
}

const COMMON = ['password', 'qwerty', 'invoice', 'hisaab', 'pakistan', 'admin', 'welcome', 'letmein', '123456', 'abc123'];

/**
 * The rules a new password must meet. The first four are also enforced by the API
 * (AuthController::register); the last two need the other form values, so they are checked here.
 */
export function passwordRules(password: string, personal: string[] = []) {
  const lower = password.toLowerCase();
  const words = personal
    .flatMap((v) => v.toLowerCase().split(/[\s@._-]+/))
    .filter((w) => w.length >= 4);
  return [
    { id: 'length', label: 'At least 10 characters', ok: password.length >= 10 },
    { id: 'case', label: 'Upper and lower case letters', ok: /[a-z]/.test(password) && /[A-Z]/.test(password) },
    { id: 'number', label: 'At least one number', ok: /\d/.test(password) },
    { id: 'symbol', label: 'At least one symbol (e.g. ! @ # $)', ok: /[^A-Za-z0-9]/.test(password) },
    { id: 'common', label: 'Not a common or easily guessed word', ok: password.length > 0 && !COMMON.some((w) => lower.includes(w)) && !/(.)\1{3,}/.test(password) },
    { id: 'personal', label: 'Doesn’t include your name, email or business', ok: password.length > 0 && !words.some((w) => lower.includes(w)) },
  ];
}

export function isStrongPassword(password: string, personal: string[] = []) {
  return passwordRules(password, personal).every((r) => r.ok);
}

const LEVELS = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'];

/** Strength bar plus a live checklist of the rules. */
export function PasswordStrength({ password, personal = [], id }: { password: string; personal?: string[]; id?: string }) {
  const rules = passwordRules(password, personal);
  const passed = rules.filter((r) => r.ok).length;
  // 0..4: every rule must pass for "Strong"; length past 14 nudges a passing password from Good to Strong.
  const level = !password ? 0 : passed === rules.length ? (password.length >= 14 ? 4 : 3) : Math.min(2, Math.floor((passed / rules.length) * 3));
  return (
    <div className="pwStrength" id={id} data-level={password ? level : undefined} aria-live="polite">
      <div className="pwBar" aria-hidden="true">{[0, 1, 2, 3].map((i) => <span key={i} className={password && i < Math.max(1, level) ? 'on' : ''} />)}</div>
      <p className="pwLabel">{password ? `Password strength: ${LEVELS[level]}` : 'Choose a strong password'}</p>
      <ul className="pwRules">
        {rules.map((r) => (
          <li key={r.id} className={r.ok ? 'ok' : ''}>
            <span aria-hidden="true">{r.ok ? '✓' : '•'}</span> {r.label}<span className="srOnly">{r.ok ? ' (met)' : ' (not met)'}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
