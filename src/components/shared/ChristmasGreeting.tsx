import { TreePine } from 'lucide-react';

export function ChristmasGreeting() {
  return (
    <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-[var(--mp-line)] bg-[var(--mp-surface)] px-3 py-1.5 text-center text-xs font-semibold leading-5 text-[var(--mp-ink)] sm:text-sm">
      <TreePine aria-hidden="true" size={17} className="shrink-0 text-[var(--mp-green-text)]" />
      <span>Merry Christmas from MotionPlay</span>
      <span aria-hidden="true" className="text-[#a86808] dark:text-[#ffda80]">✦</span>
    </div>
  );
}
