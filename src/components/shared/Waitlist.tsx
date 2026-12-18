import { joinWaitlist } from '../../lib/waitlist';
import { useState, type FormEvent } from 'react';
import { sanitizeWaitlistEmail } from '../../lib/storage';

export function Waitlist() {
  const [waitlistEmail, setWaitlistEmail] = useState('');
  const [waitlistStatus, setWaitlistStatus] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const email = sanitizeWaitlistEmail(waitlistEmail);
    if (!email) return setWaitlistStatus('Please check your email address.');
    const website = new FormData(event.currentTarget).get('website');
    setBusy(true);
    setWaitlistStatus('');
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    try {
      const result = await joinWaitlist(email, website, controller.signal);
      if (result === 'invalid') return setWaitlistStatus('Please check your email address.');
      if (result === 'limited') return setWaitlistStatus('Please wait a minute before trying again.');
      setWaitlistEmail('');
      setWaitlistStatus('Thanks! Your request has been sent to MotionPlay.');
    } catch {
      setWaitlistStatus('We couldn’t confirm your signup. Please retry or use Contact below.');
    } finally {
      window.clearTimeout(timeout);
      setBusy(false);
    }
  }
  return (
    <>
        <form
          onSubmit={submit} method="post" aria-busy={busy}
          className="mx-auto mt-8 flex max-w-md flex-col sm:flex-row gap-3"
        >
          <input hidden name="website" autoComplete="off" tabIndex={-1} />
          <input
            type="email" name="email" autoComplete="email" disabled={busy}
            maxLength={254}
            required
            value={waitlistEmail}
            onChange={(e) => { setWaitlistEmail(e.target.value); setWaitlistStatus(''); }}
            placeholder="you@email.com"
            aria-label="Email address"
            className="min-h-[48px] flex-1 rounded-full border border-[var(--mp-line)] bg-[var(--mp-surface)] px-5 py-2.5 text-sm text-[var(--mp-ink)]"
          />
          <button
            type="submit" disabled={busy}
            className="min-h-[48px] whitespace-nowrap rounded-full bg-[#8ef012] px-6 py-2.5 text-xs font-bold text-[#141914] transition-transform hover:scale-[1.02]"
          >
            {busy ? 'Sending…' : 'Join the list'}
          </button>
        </form>
        <p className="mt-3 text-xs text-[var(--mp-muted)]">We use Web3Forms to send your email address to MotionPlay for early access updates.</p>
        {waitlistStatus && (
          <p role="status" className="mt-3 text-xs font-medium text-[var(--mp-muted)]">
            <p className="mt-3 text-xs text-[var(--mp-muted)]">We use Web3Forms to send your email address to MotionPlay for early access updates.</p>
        {waitlistStatus}
          </p>
        )}
    </>
  );
}
