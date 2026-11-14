import React from 'react';

/**
 * The illustrative card of the side panel: a company certificate with its seal, drawn in translucent whites so it
 * takes the host's brand color underneath. Decorative.
 */
export const KybRailArt = ({ brand }) => (
  <svg width="96" height="120" viewBox="0 0 132 164" aria-hidden="true" focusable="false">
    <rect x="1" y="1" width="130" height="162" rx="14" fill="rgba(255,255,255,0.16)" stroke="rgba(255,255,255,0.28)" />
    <g stroke="rgba(255,255,255,0.10)" strokeWidth="4">
      <path d="M-20 120 L60 40" />
      <path d="M0 150 L100 50" />
      <path d="M30 170 L140 60" />
    </g>
    <rect x="16" y="18" width="46" height="7" rx="3.5" fill="rgba(255,255,255,0.85)" />
    <rect x="16" y="34" width="84" height="5" rx="2.5" fill="rgba(255,255,255,0.4)" />
    <rect x="16" y="45" width="70" height="5" rx="2.5" fill="rgba(255,255,255,0.4)" />
    <rect x="16" y="56" width="78" height="5" rx="2.5" fill="rgba(255,255,255,0.4)" />
    <rect x="16" y="80" width="40" height="22" rx="4" fill="rgba(255,255,255,0.22)" />
    <circle cx="98" cy="128" r="20" fill="#ffffff" />
    <circle cx="98" cy="128" r="15" fill="none" stroke="rgba(0,0,0,0.12)" strokeDasharray="2 3" />
    <path d="M90 128 l5.5 5.5 L107 122" fill="none" stroke={brand} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    <g fill="rgba(255,255,255,0.35)">
      <circle cx="24" cy="132" r="1.4" />
      <circle cx="34" cy="140" r="1.1" />
      <circle cx="46" cy="128" r="1.2" />
      <circle cx="58" cy="146" r="1" />
    </g>
  </svg>
);
