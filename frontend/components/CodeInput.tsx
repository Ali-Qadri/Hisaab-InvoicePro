'use client';

import { InputHTMLAttributes, useEffect, useState } from 'react';

/**
 * A 6-digit emailed code. Keeps digits only, so a code typed or pasted with spaces
 * ("626 655") still fits. No maxLength: it would count the spaces and cut digits off.
 */
export function CodeInput({ value, onValue, className = '', ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> & { value: string; onValue: (code: string) => void }) {
  return (
    <input
      {...props}
      className={('codeInput ' + className).trim()}
      value={value}
      onChange={(e) => onValue(e.target.value.replace(/\D/g, '').slice(0, 6))}
      inputMode="numeric"
      autoComplete="one-time-code"
      placeholder="000000"
      spellCheck={false}
    />
  );
}

/** Seconds left before "send a new code" is allowed again. Call `start(n)` after each send. */
export function useCountdown(initial = 0) {
  const [left, setLeft] = useState(initial);
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  return [left, setLeft] as const;
}

/** The retry_after our API sends with "please wait" answers, if any. */
export function retryAfter(err: unknown): number | undefined {
  const body = (err as { body?: { retry_after?: number } } | null)?.body;
  return typeof body?.retry_after === 'number' ? body.retry_after : undefined;
}
