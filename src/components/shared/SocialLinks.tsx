import { Mail } from 'lucide-react';
const networks = [
  {
    name: 'LinkedIn',
    url: 'https://www.linkedin.com/company/motion-play-game',
    path: 'M20.45 20.45H16.9v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.36V9h3.41v1.56h.05a3.74 3.74 0 0 1 3.37-1.85c3.6 0 4.26 2.37 4.26 5.45v6.29ZM5.34 7.43a2.07 2.07 0 1 1 0-4.14 2.07 2.07 0 0 1 0 4.14ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z',
  },
  {
    name: 'X',
    url: 'https://x.com/MotionPlayGame',
    path: 'M18.9 2H22l-7.1 8.13L23.25 22h-6.54l-5.12-7.25L5.24 22H2.12l8.02-9.17L2.12 2h6.7l4.63 6.28L18.9 2ZM17.8 20h1.83L7.81 3.9H5.85L17.8 20Z',
  },
];

export function SocialLinks() {
  return (
    <div role="group" aria-label="Connect with MotionPlay" className="flex items-center gap-2">
      <a href="mailto:motionplaygame@gmail.com" aria-label="Email MotionPlay at motionplaygame@gmail.com"
        className="inline-flex h-11 items-center gap-2 rounded-full border border-[var(--mp-line)] px-4 text-sm text-[var(--mp-ink)] hover:bg-[var(--mp-sage)] focus-visible:outline-2 focus-visible:outline-offset-2">
        <Mail size={17} aria-hidden="true" /> Contact
      </a>
      {networks.map(({ name, url, path }) => (
        <a key={name} href={url} target="_blank" rel="noopener noreferrer"
          aria-label={`MotionPlay on ${name} (opens in a new tab)`}
          title={`MotionPlay on ${name}`}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--mp-line)] text-[var(--mp-ink)] hover:bg-[var(--mp-sage)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--mp-green-text)] motion-safe:transition-colors">
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path fillRule="evenodd" d={path} />
          </svg>
        </a>
      ))}
    </div>
  );
}
