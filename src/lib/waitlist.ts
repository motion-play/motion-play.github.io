export const endpoint = 'https://api.web3forms.com/submit';
export async function joinWaitlist(email: string, website: FormDataEntryValue | null, signal: AbortSignal) {
  if (website) return 'invalid';
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      access_key: 'ff933628-c5b0-4105-8d26-e642e2f995ae',
      subject: 'MotionPlay | New waitlist signup',
      from_name: 'MotionPlay Waitlist',
      email,
      message: 'Please add me to the MotionPlay early access list.',
    }),
    signal,
  });
  if (response.status === 429) return 'limited';
  if (!response.ok || (await response.json()).success !== true) throw Error('Signup unconfirmed');
  return 'sent';
}
