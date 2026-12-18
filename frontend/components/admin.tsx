'use client';

import { FormEvent, useState } from 'react';
import { api } from '@/lib/api';
import { date } from '@/lib/format';
import { Field, Modal } from '@/components/ui';

// Shared pieces of the platform admin panel (admin.example.com).

export type AccountStatus = 'pending' | 'active' | 'suspended';

export type AccountRow = {
  id: string; legal_name: string; display_name: string | null; email: string | null; phone: string | null;
  province: string | null; city: string | null; ntn: string | null; status: AccountStatus; status_reason: string | null;
  created_at: string; owner: { name: string; email: string; email_verified: boolean } | null;
  users_count: number; invoices_issued: number; last_active_at: string | null;
};

export type ActionResult = { message: string; status?: AccountStatus; emails_sent: number; emails_failed: number };

export const STATUS_TEXT: Record<AccountStatus, string> = { pending: 'Awaiting approval', active: 'Active', suspended: 'Suspended' };

export function AccountStatusBadge({ status }: { status: AccountStatus }) {
  return <span className={'badge ' + status}>{STATUS_TEXT[status] || status}</span>;
}

/** "3 hours ago", "2 days ago", or a date for anything older than a month. */
export function ago(value: string | null | undefined): string {
  if (!value) return 'Never';
  // Raw database times ("2026-12-09 19:54:08") are in the server's timezone, Pakistan time (UTC+5).
  const then = new Date(value.includes('T') ? value : value.replace(' ', 'T') + '+05:00').getTime();
  const mins = Math.round((Date.now() - then) / 60000);
  if (mins < 2) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.round(hours / 24);
  if (days <= 30) return `${days} day${days === 1 ? '' : 's'} ago`;
  return date(value);
}

/** Turns an audit event name into words for the activity lists. */
export function eventText(event: string): string {
  const map: Record<string, string> = {
    'account.registered': 'Signed up',
    'admin.approved': 'Approved by admin',
    'admin.declined': 'Signup declined by admin',
    'admin.suspended': 'Suspended by admin',
    'admin.reactivated': 'Reactivated by admin',
    'admin.emailed': 'Emailed by admin',
    'admin.deleted': 'Deleted by admin',
    'terms.accepted': 'Accepted the terms',
    'account.email_verified': 'Verified email',
    'account.password_changed': 'Changed password',
    'account.password_reset': 'Reset password',
    'account.two_factor_enabled': 'Turned on two-factor sign-in',
    'account.two_factor_disabled': 'Turned off two-factor sign-in',
    'invoice.issued': 'Issued an invoice',
    'invoice.created': 'Created an invoice draft',
    'invoice.voided': 'Voided an invoice',
    'invoice.payment_recorded': 'Recorded a payment',
    'business.updated': 'Updated business profile',
  };
  if (map[event]) return map[event];
  const [thing, verb] = event.split('.');
  return `${(verb || '').replace(/_/g, ' ')} ${thing}`.trim().replace(/^./, (c) => c.toUpperCase());
}

/** The "an email was sent" confirmation shown after every admin action. */
export function resultText(r: ActionResult): string {
  if (r.emails_failed && !r.emails_sent) return `${r.message} The email to the account owner could not be sent; check the mail settings.`;
  const n = r.emails_sent;
  return `${r.message} ${n === 1 ? 'The account owner has been emailed.' : n > 1 ? `${n} people in this account have been emailed.` : ''}`.trim();
}

type Target = Pick<AccountRow, 'id' | 'legal_name' | 'status'>;
export type AdminAction = 'suspend' | 'email' | 'delete';

/**
 * The dialogs for actions that need input: suspend/decline (a reason), send email (subject and message)
 * and delete (type the business name). Approve and reactivate need none.
 */
export function ActionDialog({ action, account, onClose, onDone }: { action: AdminAction; account: Target; onClose: () => void; onDone: (r: ActionResult) => void }) {
  const [reason, setReason] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const declining = action === 'suspend' && account.status === 'pending';

  const copy = {
    suspend: declining
      ? { title: 'Decline signup', button: 'Decline and email owner', intro: 'The owner can’t use Hisaab and is emailed the reason below. You can approve the account later from its page.' }
      : { title: 'Suspend account', button: 'Suspend and email owner', intro: 'Everyone in this business is signed out and can’t sign in until you reactivate it. Their data is kept. The owner is emailed the reason below.' },
    email: { title: 'Email account owner', button: 'Send email', intro: 'Sent from noreply@example.com in the Hisaab email style. Replies go to support@example.com.' },
    delete: { title: 'Delete account permanently', button: 'Delete permanently', intro: 'This deletes the business, its users, customers, products and every invoice. It cannot be undone. The owner is emailed before the data is removed.' },
  }[action];

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError(''); setErrors({});
    try {
      const r = action === 'suspend'
        ? await api<ActionResult>(`/super-admin/tenants/${account.id}/suspend`, { method: 'POST', body: { reason } })
        : action === 'email'
          ? await api<ActionResult>(`/super-admin/tenants/${account.id}/email`, { method: 'POST', body: { subject, message } })
          : await api<ActionResult>(`/super-admin/tenants/${account.id}`, { method: 'DELETE', body: { confirm, reason: reason || null } });
      onDone(r);
    } catch (x) {
      const fields = (x as { fields?: Record<string, string[]> }).fields || {};
      if (Object.keys(fields).length) setErrors(Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, v[0]])));
      else setError((x as Error).message);
      setBusy(false);
    }
  }

  const canSubmit = action === 'delete' ? confirm.trim() === account.legal_name.trim() : action === 'email' ? subject.trim() && message.trim() : reason.trim().length >= 5;

  return (
    <Modal title={copy.title} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <p className="full adminIntro">{copy.intro}</p>
        {action === 'suspend' && (
          <Field full label={declining ? 'Why are you declining this signup?' : 'Why are you suspending this account?'} error={errors.reason} hint="The owner sees this in the email.">
            <textarea rows={4} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={1000} required autoFocus
              placeholder={declining ? 'e.g. We couldn’t confirm your NTN. Reply with your FBR registration certificate.' : 'e.g. Unpaid subscription since 1 December.'} />
          </Field>
        )}
        {action === 'email' && <>
          <Field full label="Subject" error={errors.subject}>
            <input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={150} required autoFocus placeholder="e.g. Please complete your business profile" />
          </Field>
          <Field full label="Message" error={errors.message} hint="Leave a blank line between paragraphs. The greeting and our contact details are added for you.">
            <textarea rows={8} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={5000} required />
          </Field>
        </>}
        {action === 'delete' && <>
          <Field full label="Reason (optional)" error={errors.reason} hint="Included in the email to the owner.">
            <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={1000} placeholder="e.g. Deleted at the owner’s request." />
          </Field>
          <Field full label={`Type “${account.legal_name}” to confirm`} error={errors.confirm}>
            <input value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" spellCheck={false} />
          </Field>
        </>}
        {error && <div className="full alert error" role="alert">{error}</div>}
        <div className="full actions">
          <button type="button" className="b ghost" onClick={onClose}>Cancel</button>
          <button className={'b ' + (action === 'email' ? 'primary' : 'danger')} disabled={busy || !canSubmit}>{busy ? 'Working…' : copy.button}</button>
        </div>
      </form>
    </Modal>
  );
}
