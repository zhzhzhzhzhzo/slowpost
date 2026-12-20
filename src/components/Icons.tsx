import React from 'react';

interface IconProps {
  size?: number;
  className?: string;
}

const baseProps = (size: number, className?: string) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  shapeRendering: 'geometricPrecision' as const,
  'aria-hidden': true as const,
  className,
});

export const IconPlus: React.FC<IconProps> = ({ size = 20, className }) => (
  <svg {...baseProps(size, className)}>
    <line x1="12" y1="4" x2="12" y2="20" />
    <line x1="4" y1="12" x2="20" y2="12" />
  </svg>
);

export const IconBack: React.FC<IconProps> = ({ size = 20, className }) => (
  <svg {...baseProps(size, className)}>
    <polyline points="14 5 7 12 14 19" />
    <line x1="7" y1="12" x2="20" y2="12" />
  </svg>
);

export const IconClose: React.FC<IconProps> = ({ size = 20, className }) => (
  <svg {...baseProps(size, className)}>
    <line x1="6" y1="6" x2="18" y2="18" />
    <line x1="18" y1="6" x2="6" y2="18" />
  </svg>
);

export const IconImage: React.FC<IconProps> = ({ size = 20, className }) => (
  <svg {...baseProps(size, className)}>
    <rect x="3" y="4" width="18" height="16" />
    <circle cx="9" cy="10" r="1.5" />
    <polyline points="21 16 15.5 11 9.5 17 7 14.5 3 18" />
  </svg>
);

export const IconSticker: React.FC<IconProps> = ({ size = 20, className }) => (
  <svg {...baseProps(size, className)}>
    <rect x="3" y="3" width="18" height="18" />
    <line x1="9" y1="9.5" x2="9" y2="9.6" strokeWidth="2.2" />
    <line x1="15" y1="9.5" x2="15" y2="9.6" strokeWidth="2.2" />
    <path d="M8.5 14.5C9.5 16 14.5 16 15.5 14.5" />
  </svg>
);

export const IconSend: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg {...baseProps(size, className)}>
    <line x1="12" y1="19" x2="12" y2="5" />
    <polyline points="6 11 12 5 18 11" />
  </svg>
);

export const IconTrash: React.FC<IconProps> = ({ size = 19, className }) => (
  <svg {...baseProps(size, className)}>
    <line x1="4" y1="6" x2="20" y2="6" />
    <polyline points="9 6 9 3.5 15 3.5 15 6" />
    <rect x="6" y="6" width="12" height="14" />
    <line x1="10" y1="10" x2="10" y2="16" />
    <line x1="14" y1="10" x2="14" y2="16" />
  </svg>
);

export const IconShuffle: React.FC<IconProps> = ({ size = 16, className }) => (
  <svg {...baseProps(size, className)}>
    <rect x="4" y="4" width="16" height="16" />
    <circle cx="9" cy="9" r="1.2" fill="currentColor" stroke="none" />
    <circle cx="15" cy="9" r="1.2" fill="currentColor" stroke="none" />
    <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
    <circle cx="9" cy="15" r="1.2" fill="currentColor" stroke="none" />
    <circle cx="15" cy="15" r="1.2" fill="currentColor" stroke="none" />
  </svg>
);

export const IconSunMoon: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg {...baseProps(size, className)}>
    <circle cx="12" cy="12" r="7" />
    <path d="M12 5 A7 7 0 0 1 12 19 Z" fill="currentColor" stroke="none" />
  </svg>
);

export const IconSelectMode: React.FC<IconProps> = ({ size = 19, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="m2 7 2.5 2.5L9 5M12 7.5h10M2 16l2.5 2.5L9 14M12 16.5h10" />
  </svg>
);

export const IconEdit: React.FC<IconProps> = ({ size = 18, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="m4 15 12-12 5 5L9 20l-6 1zM13 6l5 5M14 20h7" />
  </svg>
);
export const IconDownload: React.FC<IconProps> = ({ size = 19, className }) => (
  <svg {...baseProps(size, className)}>
    <path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5" />
  </svg>
);
export const IconCheck: React.FC<IconProps> = ({ size = 19, className }) => (
  <svg {...baseProps(size, className)}><path d="m4 12 5 5L20 6" /></svg>
);
export const IconFit = ({ fit }: { fit: boolean }) => (
  <svg {...baseProps(19)}>
    <path d={fit ? 'M2 8h6V2m8 0v6h6M2 16h6v6m8 0v-6h6' : 'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6'} />
  </svg>
);
export const IconPost = () => (
  <svg width="41" height="24" viewBox="0 0 45 26" stroke="currentColor" fill="none" strokeWidth="2.45" aria-hidden>
    <path d="M14 2h29v22H14zM14 3l14.5 12L43 3M3 6h7M0 13h10m-5 7h5" />
  </svg>
);
