import type { ExportTemplateId } from '../types';

// Small print samples stay legible at 32px. They mirror the seven paper stocks.
export function Sample({ id }: { id: ExportTemplateId }) {
  const content = {
    receipt: <>
      <path d="M3 4l3-2 3 2 3-2 3 2 3-2 3 2 3-2 3 2 3-2 3 2v36l-3 2-3-2-3 2-3-2-3 2-3-2-3 2-3-2-3 2-3-2z" fill="#fffef8" stroke="#b6b6ad" strokeWidth=".7" />
      <path d="M7 10h8m-8 5h22M7 19h17M7 23h21M7 27h13M7 32v5m2-5v5m3-5v5m2-5v5m3-5v5m2-5v5" stroke="#373833" />
      <circle cx="26" cy="33" r="4.4" stroke="#bf392c" strokeWidth="1.2" fill="none" />
    </>,
    bubbles: <>
      <rect x="2" y="2" width="32" height="40" fill="#fff" stroke="#d2d2cb"/>
      <g fill="#8eaabd"><rect x="6" y="8" width="19" height="6" rx="3"/><rect x="6" y="17" width="23" height="10" rx="4"/><rect x="6" y="30" width="12" height="6" rx="3"/></g>
    </>,
    postmark: <>
      <rect x="2" y="2" width="32" height="40" fill="#f6efdf" stroke="#c8bca1" strokeWidth=".7"/>
      <path stroke="#b9a88e" d="M6 10h7M6 19h24M6 24h24M6 29h24M6 34h16" />
      <g stroke="#b04832" fill="none"><circle cx="25" cy="10" r="4.5"/><path d="M28 8l-11 3m11 0-11 3"/></g>
    </>,
    ticket: <>
      <path d="M3 4l2-2h26l2 2v14a2 2 0 0 0 0 4v18l-2 2H5l-2-2V22a2 2 0 0 0 0-4z" stroke="#aab0a4" fill="#f5f0dd" />
      <path d="M3 4l2-2h26l2 2v4H3zM6 12h6v3H6zm18 0h6v3h-6z" fill="#164547"/>
      <path stroke="#164547" d="M14 13.5h8M7 25h21M7 29h16M7 33h19" /><path d="M7 20h22" strokeDasharray="2 2" stroke="#7a8e7d"/>
      <path d="m20 38 9-2" stroke="#b44429" strokeWidth="2"/>
    </>,
    pager: <>
      <rect x="1.25" y="3" width="33.5" height="38.5" rx="4.8" fill="#c9bda9" stroke="#b2a68f" strokeWidth=".65"/>
      <rect x="1.6" y="3" width="32.8" height="37.4" rx="4.6" fill="#f2eddf"/>
      <circle cx="5" cy="6" r=".9" fill="#d8743e"/>
      <path stroke="#857a68" strokeWidth="1.15" d="M7 6h7m10-.9v1.8m2-1.8v1.8m2-1.8v1.8m2-1.8v1.8"/>
      <rect x="3.35" y="8.7" width="29.3" height="23.6" rx="2.2" fill="#c7d0b5" stroke="#56574e" strokeWidth="1.15"/>
      <path d="M6 12h6m12 0h6M6 15h24M6 19h11M6 23h23M6 26h17M6 29h7" stroke="#364332" strokeDasharray="2 1"/>
      <g stroke="#a59b88" strokeWidth=".75" fill="#fffaf0">
        <rect x="4" y="35" width="5" height="3" rx="1.5"/><rect x="10.4" y="35" width="5" height="3" rx="1.5"/>
      </g>
      <circle cx="28.5" cy="36.5" r="2.65" fill="#eb8552" stroke="#b36439" strokeWidth=".6"/>
    </>,
    film: <>
      <path fill="#181715" d="M1 2h34v40H1z"/><path stroke="#ede1cf" strokeWidth="2" strokeDasharray="3 2" d="M4 3v38M32 3v38"/>
      <path fill="#44403c" d="M8 6h20v13H8zm0 17h20v14H8z"/><path stroke="#ffa453" d="M19 16h6m-6 18h6"/>
    </>,
    calendar: <>
      <path fill="#fffef8" stroke="#d2d2cb" d="M2 2h32v40H2z"/>
      <path d="M8 26h20M8 30h18M8 34h14M10 5h2m12 0h2" stroke="#262525"/>
      <text x="6" y="22" fontSize="16" fontFamily="Arial" fontWeight="bold" fill="#202120">12</text>
      <path stroke="#c53525" strokeWidth="2" d="M23 13h7m-7 4h5"/>
    </>,
  };
  return <svg width="36" height="44" viewBox="0 0 36 44" aria-hidden>{content[id]}</svg>;
}
