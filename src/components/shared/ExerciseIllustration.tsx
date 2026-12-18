import React from 'react';
import type { ExerciseItem } from '../../types/motionplay';

interface ExerciseIllustrationProps {
  poseArt: ExerciseItem['poseArt'];
  tone?: 'studio' | 'hero' | 'dark';
}

export const ExerciseIllustration: React.FC<ExerciseIllustrationProps> = ({
  poseArt,
  tone = 'studio',
}) => {
  let legs = 'M150 154 L126 214 L122 272 M150 154 L174 214 L178 272';
  let arms = 'M150 94 L110 126 L98 168 M150 94 L190 126 L202 168';
  let joints: [number, number][] = [
    [110, 126],
    [190, 126],
    [126, 214],
    [174, 214],
  ];

  if (poseArt === 'warrior') {
    legs = 'M150 154 L88 192 L88 272 M150 154 L218 220 L254 272';
    arms = 'M150 94 L72 94 L28 94 M150 94 L228 94 L272 94';
    joints = [
      [72, 94],
      [228, 94],
      [88, 192],
      [218, 220],
    ];
  } else if (poseArt === 'tree') {
    legs = 'M150 154 L150 272 M150 154 L204 202 L154 216';
    arms = 'M150 94 L112 54 L150 18 M150 94 L188 54 L150 18';
    joints = [
      [112, 54],
      [188, 54],
      [204, 202],
      [150, 216],
    ];
  } else if (poseArt === 'sit') {
    legs = 'M150 154 L208 184 L272 184 M150 154 L96 186 L150 186';
    arms = 'M150 94 L190 132 L222 166 M150 94 L114 134 L90 166';
    joints = [
      [190, 132],
      [208, 184],
      [96, 186],
    ];
  } else if (poseArt === 'reach') {
    arms = 'M150 94 L104 54 L176 16 M150 94 L196 138 L202 172';
    joints = [
      [104, 54],
      [176, 16],
      [196, 138],
    ];
  } else if (poseArt === 'squat') {
    legs = 'M150 154 L206 190 L176 268 M150 154 L190 196 L152 268';
    arms = 'M150 94 L206 112 L256 112 M150 94 L198 118 L244 120';
    joints = [
      [206, 112],
      [206, 190],
      [190, 196],
    ];
  }

  const limbStroke =
    tone === 'hero' ? '#172017' : tone === 'dark' ? '#e7efe5' : '#35482f';
  const headFill =
    tone === 'hero' ? '#172017' : tone === 'dark' ? '#8ef012' : '#4a6441';
  const jointAccent =
    tone === 'hero' ? '#ffffff' : tone === 'dark' ? '#8ef012' : '#75bf22';
  const haloStroke =
    tone === 'hero' ? 'rgba(23, 32, 23, 0.16)' : tone === 'dark' ? 'rgba(142, 240, 18, 0.18)' : 'rgba(255, 255, 255, 0.65)';

  return (
    <svg
      viewBox="0 0 300 300"
      role="img"
      aria-label="Illustrated movement guide"
      className="h-full w-full max-w-[360px]"
    >
      {/* Orbital studio reference rings */}
      <circle
        cx="150"
        cy="150"
        r="116"
        fill="none"
        stroke={haloStroke}
        strokeWidth="2"
        strokeDasharray="6 8"
      />
      <circle cx="150" cy="150" r="84" fill={haloStroke} opacity="0.35" />

      {/* Grounding floor shadow */}
      <ellipse cx="150" cy="278" rx="74" ry="8" fill={limbStroke} opacity="0.16" />

      {/* Kinetic body silhouette */}
      <g
        stroke={limbStroke}
        strokeWidth="14"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="150" cy="52" r="22" fill={headFill} stroke="none" />
        <path d={`M150 86 L150 154 ${legs}`} />
        <path d={arms} />
      </g>

      {/* Subtle anatomical tracking joint markers */}
      <circle cx="150" cy="94" r="4.5" fill={jointAccent} />
      <circle cx="150" cy="154" r="4.5" fill={jointAccent} />
      {joints.map(([cx, cy], idx) => (
        <circle key={idx} cx={cx} cy={cy} r="4.5" fill={jointAccent} />
      ))}

      <path d="M26 280 H274" stroke={limbStroke} opacity="0.28" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
};
