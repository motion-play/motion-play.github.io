import React from 'react';

interface ComingSoonPosterArtProps {
  id: string;
  accent: string;
}

export const ComingSoonPosterArt: React.FC<ComingSoonPosterArtProps> = ({
  id,
  accent,
}) => {
  return (
    <div
      className="relative flex h-44 w-full items-center justify-center overflow-hidden rounded-2xl bg-[#111511] p-4"
      style={{
        color: accent,
        backgroundImage: `radial-gradient(circle at 78% 22%, ${accent}33, transparent 62%), radial-gradient(circle at 18% 84%, ${accent}18, transparent 58%)`,
      }}
    >
      {/* Subtle coordinate calibration frame */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-3 rounded-xl border border-white/[0.07]"
      />

      {id === 'slice-storm' && (
        <svg
          viewBox="0 0 300 260"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-full w-full transition-transform duration-300 group-hover:scale-105"
        >
          <path d="M104 80a50 50 0 0 0 0 100z" fill="currentColor" transform="translate(-9 5)" />
          <path d="M112 80a50 50 0 0 1 0 100z" fill="currentColor" transform="translate(9 -5)" />
          <circle cx="210" cy="96" r="30" fill="currentColor" />
          <circle cx="210" cy="96" r="12" stroke="#111511" strokeWidth="4" />
          <path d="M30 214 270 46" stroke="#ffffff" strokeWidth="8" />
          <path d="M52 232 250 90" stroke="#ffffff" strokeWidth="3" opacity="0.5" />
        </svg>
      )}

      {id === 'hoop-hero' && (
        <svg
          viewBox="0 0 300 260"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-full w-full transition-transform duration-300 group-hover:scale-105"
        >
          <circle cx="90" cy="178" r="38" fill="currentColor" stroke="none" />
          <path d="M52 178h76M90 140v76" stroke="#111511" strokeWidth="4" />
          <path d="M122 150Q160 40 204 92" strokeDasharray="2 14" />
          <rect x="236" y="38" width="10" height="90" rx="3" fill="#ffffff" stroke="none" />
          <path d="M164 94h72" stroke="#ffffff" />
          <path
            d="M170 100l12 40m16-40 6 40m14-40-2 40m16-40-14 40"
            stroke="#ffffff"
            strokeWidth="3"
            opacity="0.65"
          />
        </svg>
      )}

      {id === 'beat-strike' && (
        <svg
          viewBox="0 0 300 260"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-full w-full transition-transform duration-300 group-hover:scale-105"
        >
          <circle cx="150" cy="130" r="22" fill="currentColor" stroke="none" />
          <circle cx="150" cy="130" r="48" opacity="0.75" />
          <circle cx="150" cy="130" r="76" opacity="0.38" />
          <path
            d="M28 70l30-18h26l-30 18zM216 210l30-18h26l-30 18z"
            fill="#ffffff"
            stroke="none"
          />
          <path d="M150 130 232 60" stroke="#ffffff" strokeWidth="3" opacity="0.55" />
        </svg>
      )}

      {id === 'goal-guard' && (
        <svg
          viewBox="0 0 300 260"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-full w-full transition-transform duration-300 group-hover:scale-105"
        >
          <path d="M44 208V90h212v118" stroke="#ffffff" />
          <path
            d="M44 120h212M44 150h212M44 180h212M90 90v118M136 90v118M182 90v118M228 90v118"
            strokeWidth="2"
            opacity="0.35"
          />
          <circle cx="192" cy="150" r="24" fill="currentColor" stroke="none" />
          <path d="M168 150h48M192 126v48" stroke="#111511" strokeWidth="3" />
          <path d="M60 196q40-70 110-48" stroke="#ffffff" strokeDasharray="2 12" />
        </svg>
      )}

      {id === 'summit-rush' && (
        <svg
          viewBox="0 0 300 260"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-full w-full transition-transform duration-300 group-hover:scale-105"
        >
          <path d="M16 224 106 72l50 78 40-52 88 126z" fill="currentColor" stroke="none" />
          <path d="M106 72 86 106l20-8 20 10z" fill="#ffffff" stroke="none" />
          <path d="M106 72V36" stroke="#ffffff" />
          <path d="M106 36l32 10-32 10z" fill="#ffffff" stroke="none" />
          <circle cx="196" cy="98" r="5" fill="#ffffff" stroke="none" />
        </svg>
      )}

      {id === 'zen-flow' && (
        <svg
          viewBox="0 0 300 260"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-full w-full transition-transform duration-300 group-hover:scale-105"
        >
          <circle cx="150" cy="120" r="96" opacity="0.2" />
          <circle cx="150" cy="120" r="70" opacity="0.34" />
          <circle cx="150" cy="58" r="15" fill="currentColor" stroke="none" />
          <path
            d="M150 82v68M150 100 108 44M150 100 192 44M150 150l-26 62M150 150l26 62"
            stroke="#ffffff"
            strokeWidth="9"
          />
          <path d="M70 230h160" strokeWidth="8" />
        </svg>
      )}
    </div>
  );
};
