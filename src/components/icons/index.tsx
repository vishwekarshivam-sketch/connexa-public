import type { CSSProperties, HTMLAttributes } from 'react';
import { CxV2SvgById, type CxV2IconId } from './connexa-v2-raw';

export type CxIconProps = {
  size?: number;
  className?: string;
  style?: CSSProperties;
  title?: string;
} & Omit<HTMLAttributes<HTMLSpanElement>, 'children' | 'id'>;

function CxRawIcon({
  id,
  size = 18,
  className,
  style,
  title,
  ...rest
}: CxIconProps & { id: CxV2IconId }) {
  const svg = CxV2SvgById[id];

  return (
    <span
      role={title ? 'img' : 'presentation'}
      aria-label={title}
      className={className}
      style={{
        width: size,
        height: size,
        display: 'inline-block',
        lineHeight: 0,
        ...style,
      }}
      dangerouslySetInnerHTML={{ __html: svg }}
      {...rest}
    />
  );
}

const makeIcon = (id: CxV2IconId) => {
  const Icon = (props: CxIconProps) => <CxRawIcon id={id} {...props} />;
  Icon.displayName = `Cx${id}Icon`;
  return Icon;
};

type NavIconProps = {
  size?: number;
  active?: boolean;
  className?: string;
};

type CommonIconProps = {
  size?: number;
  className?: string;
  active?: boolean;
  tone?: 'light' | 'dark';
};

const navSvg = (size = 18) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
});

export const PulseIcon = ({ size = 18, active = false, className }: NavIconProps) => (
  <svg {...navSvg(size)} className={className}>
    <ellipse cx="9" cy="12" rx="5.5" ry="8" stroke={active ? 'rgba(200,120,120,0.80)' : 'rgba(244,240,232,0.22)'} strokeWidth="1.2" />
    <ellipse cx="15" cy="12" rx="5.5" ry="8" stroke={active ? 'rgba(200,120,120,0.45)' : 'rgba(244,240,232,0.12)'} strokeWidth="1.0" />
    <circle cx="12" cy="4.5" r="1.5" fill={active ? 'var(--rose)' : 'rgba(244,240,232,0.40)'} />
    <circle cx="12" cy="19.5" r="1.5" fill={active ? 'var(--rose)' : 'rgba(244,240,232,0.20)'} opacity={active ? 0.7 : 1} />
  </svg>
);

export const SignalsIcon = ({ size = 18, active = false, className }: NavIconProps) => (
  <svg {...navSvg(size)} className={className}>
    <polyline
      points="2.5,12 5,12 7,7.5 9,16.5 11,9.5 13,14.5 15,12 17.5,12"
      stroke={active ? 'rgba(122,184,200,0.95)' : 'rgba(244,240,232,0.25)'}
      strokeWidth={active ? '1.45' : '1.35'}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <line
      x1="17.5"
      y1="12"
      x2="21.5"
      y2="12"
      stroke={active ? 'rgba(122,184,200,0.40)' : 'rgba(244,240,232,0.10)'}
      strokeWidth="1.0"
      strokeDasharray="1.2 1.8"
      strokeLinecap="round"
    />
    <circle cx="7" cy="7.5" r="1.4" fill={active ? 'var(--aqua)' : 'rgba(244,240,232,0.40)'} />
    <circle cx="11" cy="9.5" r="1.1" fill={active ? 'var(--aqua)' : 'rgba(244,240,232,0.22)'} opacity={active ? 0.75 : 1} />
  </svg>
);

export const OrbitsIcon = ({ size = 18, active = false, className }: NavIconProps) => (
  <svg {...navSvg(size)} className={className}>
    <ellipse cx="9" cy="12" rx="5.5" ry="8" stroke={active ? 'rgba(200,120,120,0.80)' : 'rgba(244,240,232,0.22)'} strokeWidth="1.2" />
    <ellipse cx="15" cy="12" rx="5.5" ry="8" stroke={active ? 'rgba(200,120,120,0.45)' : 'rgba(244,240,232,0.12)'} strokeWidth="1.0" />
    <circle cx="12" cy="4.5" r="1.5" fill={active ? 'var(--rose)' : 'rgba(244,240,232,0.40)'} />
    <circle cx="12" cy="19.5" r="1.5" fill={active ? 'var(--rose)' : 'rgba(244,240,232,0.20)'} opacity={active ? 0.7 : 1} />
  </svg>
);

export const MySignalIcon = ({ size = 18, active = false, className }: NavIconProps) => (
  <svg {...navSvg(size)} className={className}>
    <circle cx="12" cy="12" r="8.5" stroke={active ? 'rgba(244,240,232,0.18)' : 'rgba(244,240,232,0.07)'} strokeWidth="0.75" />
    <path
      d="M12 3.5 C15 5 16.5 8.5 15.5 12 C18.5 10.5 21 11.5 21.5 12"
      stroke={active ? 'rgba(244,240,232,0.62)' : 'rgba(244,240,232,0.22)'}
      strokeWidth="1.35"
      fill="none"
      strokeLinecap="round"
    />
    <path
      d="M12 3.5 C9 5 7.5 8.5 8.5 12 C5.5 10.5 3 11.5 2.5 12"
      stroke={active ? 'rgba(244,240,232,0.45)' : 'rgba(244,240,232,0.15)'}
      strokeWidth="1.15"
      fill="none"
      strokeLinecap="round"
    />
    <path
      d="M8.5 12 C9 15.5 10.5 18.5 12 20.5 C13.5 18.5 15 15.5 15.5 12"
      stroke={active ? 'rgba(244,240,232,0.52)' : 'rgba(244,240,232,0.18)'}
      strokeWidth="1.2"
      fill="none"
      strokeLinecap="round"
    />
    <circle cx="12" cy="12" r="2.5" stroke={active ? 'rgba(244,240,232,0.65)' : 'rgba(244,240,232,0.25)'} strokeWidth="1.0" />
    <circle cx="12" cy="12" r="1.1" fill={active ? 'rgba(244,240,232,0.78)' : 'rgba(244,240,232,0.30)'} />
  </svg>
);

export const BackIcon = ({ size = 14, className, active = false }: CommonIconProps) => (
  <svg {...navSvg(size)} className={className}>
    <path
      d="M19 12 C19 8.5 16.5 5.5 12.5 5.5 C9.5 5.5 7 7 6 9"
      fill="none"
      stroke={active ? 'rgba(244,240,232,0.75)' : 'rgba(244,240,232,0.45)'}
      strokeWidth="1.3"
      strokeLinecap="round"
    />
    <polyline
      points="3.5,7.5 6,9 8.5,7"
      fill="none"
      stroke={active ? 'rgba(244,240,232,0.88)' : 'rgba(244,240,232,0.65)'}
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="6" cy="9" r="1.1" fill={active ? 'rgba(244,240,232,0.72)' : 'rgba(244,240,232,0.55)'} />
  </svg>
);

export const ChevronDownIcon = ({ size = 14, className, active = false }: CommonIconProps) => (
  <svg {...navSvg(size)} className={className} viewBox="0 0 14 14">
    <path
      d="M3.4 5.3L7 8.9l3.6-3.6"
      fill="none"
      stroke={active ? 'rgba(244,240,232,0.82)' : 'rgba(244,240,232,0.58)'}
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const ChevronLeftIcon = ({ size = 12, className, active = false }: CommonIconProps) => (
  <svg {...navSvg(size)} className={className} viewBox="0 0 12 12">
    <path
      d="M7.8 2.2L4 6l3.8 3.8"
      fill="none"
      stroke={active ? 'rgba(244,240,232,0.82)' : 'rgba(244,240,232,0.58)'}
      strokeWidth="1.35"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const ChevronRightIcon = ({ size = 12, className, active = false }: CommonIconProps) => (
  <svg {...navSvg(size)} className={className} viewBox="0 0 12 12">
    <path
      d="M4.2 2.2L8 6l-3.8 3.8"
      fill="none"
      stroke={active ? 'rgba(244,240,232,0.82)' : 'rgba(244,240,232,0.58)'}
      strokeWidth="1.35"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const SearchIcon = ({ size = 14, className, active = false }: CommonIconProps) => (
  <svg {...navSvg(size)} className={className} viewBox="0 0 14 14">
    <circle
      cx="6"
      cy="6"
      r="3.7"
      fill="none"
      stroke={active ? 'rgba(244,240,232,0.88)' : 'rgba(244,240,232,0.6)'}
      strokeWidth="1.3"
    />
    <line
      x1="8.6"
      y1="8.6"
      x2="11.6"
      y2="11.6"
      stroke={active ? 'rgba(244,240,232,0.72)' : 'rgba(244,240,232,0.45)'}
      strokeWidth="1.3"
      strokeLinecap="round"
    />
  </svg>
);

export const OpenArrowIcon = ({ size = 14, className, active = false, tone = 'light' }: CommonIconProps) => (
  <svg {...navSvg(size)} className={className} viewBox="0 0 14 14" style={{ verticalAlign: 'middle', flexShrink: 0 }}>
    <line
      x1="2.2"
      y1="7"
      x2="10.2"
      y2="7"
      stroke={tone === 'dark' ? (active ? 'rgba(26,21,16,0.95)' : 'rgba(26,21,16,0.75)') : (active ? 'rgba(244,240,232,0.86)' : 'rgba(244,240,232,0.62)')}
      strokeWidth="1.35"
      strokeLinecap="round"
    />
    <path
      d="M7.2 4l3 3-3 3"
      fill="none"
      stroke={tone === 'dark' ? (active ? 'rgba(26,21,16,0.95)' : 'rgba(26,21,16,0.75)') : (active ? 'rgba(244,240,232,0.86)' : 'rgba(244,240,232,0.62)')}
      strokeWidth="1.35"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const SupportActionArrowIcon = ({ size = 14, className, active = false }: CommonIconProps) => (
  <svg {...navSvg(size)} className={className} viewBox="0 0 14 14" style={{ verticalAlign: 'middle', flexShrink: 0 }}>
    <circle
      cx="3.1"
      cy="7"
      r="1.15"
      fill={active ? 'rgba(244,240,232,0.94)' : 'rgba(244,240,232,0.82)'}
    />
    <path
      d="M4.8 7h4.3"
      fill="none"
      stroke={active ? 'rgba(244,240,232,0.94)' : 'rgba(244,240,232,0.82)'}
      strokeWidth="1.25"
      strokeLinecap="round"
    />
    <path
      d="M7.9 4.3 10.9 7l-3 2.7"
      fill="none"
      stroke={active ? 'rgba(244,240,232,0.94)' : 'rgba(244,240,232,0.82)'}
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle
      cx="10.9"
      cy="7"
      r="0.95"
      fill={active ? 'rgba(244,240,232,0.94)' : 'rgba(244,240,232,0.64)'}
    />
  </svg>
);

export const SendSignalIcon = ({ size = 16, className, active = false }: CommonIconProps) => (
  <svg {...navSvg(size)} className={className}>
    <path
      d="M4.2 12H11.3"
      fill="none"
      stroke={active ? 'rgba(244,240,232,0.92)' : 'rgba(244,240,232,0.62)'}
      strokeWidth="1.35"
      strokeLinecap="round"
    />
    <path
      d="M10.4 8.5 C12.5 9.4 14.2 10.8 17.8 12 C14.2 13.2 12.5 14.6 10.4 15.5"
      fill="none"
      stroke={active ? 'rgba(244,240,232,0.92)' : 'rgba(244,240,232,0.62)'}
      strokeWidth="1.35"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M6 8.2 C8.8 8.2 10.6 9.5 11.6 12 C10.6 14.5 8.8 15.8 6 15.8"
      fill="none"
      stroke={active ? 'rgba(244,240,232,0.36)' : 'rgba(244,240,232,0.22)'}
      strokeWidth="1.05"
      strokeLinecap="round"
    />
    <circle cx="4.2" cy="12" r="1.2" fill={active ? 'rgba(244,240,232,0.82)' : 'rgba(244,240,232,0.48)'} />
    <circle cx="17.8" cy="12" r="1.3" fill={active ? 'rgba(244,240,232,0.96)' : 'rgba(244,240,232,0.62)'} />
  </svg>
);

export const VoicePulseIcon = ({ size = 16, className, active = false }: CommonIconProps) => (
  <svg {...navSvg(size)} className={className}>
    <path
      d="M12 6.1 C13.9 6.1 15.2 7.5 15.2 9.5 V12.4 C15.2 14.4 13.9 15.8 12 15.8 C10.1 15.8 8.8 14.4 8.8 12.4 V9.5 C8.8 7.5 10.1 6.1 12 6.1 Z"
      fill="none"
      stroke={active ? 'rgba(244,240,232,0.9)' : 'rgba(244,240,232,0.64)'}
      strokeWidth="1.3"
    />
    <path
      d="M6.8 11.8 C6.8 14.9 9 17 12 17 C15 17 17.2 14.9 17.2 11.8"
      fill="none"
      stroke={active ? 'rgba(244,240,232,0.7)' : 'rgba(244,240,232,0.42)'}
      strokeWidth="1.25"
      strokeLinecap="round"
    />
    <path
      d="M12 17.2 V19.5"
      fill="none"
      stroke={active ? 'rgba(244,240,232,0.64)' : 'rgba(244,240,232,0.38)'}
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    <path
      d="M9.5 19.8 H14.5"
      fill="none"
      stroke={active ? 'rgba(244,240,232,0.56)' : 'rgba(244,240,232,0.32)'}
      strokeWidth="1.1"
      strokeLinecap="round"
    />
    <circle cx="16.9" cy="8.2" r="1.15" fill={active ? 'rgba(122,184,200,0.88)' : 'rgba(244,240,232,0.4)'} />
  </svg>
);

export const OrbitAttachIcon = ({ size = 16, className, active = false }: CommonIconProps) => (
  <svg {...navSvg(size)} className={className}>
    <path
      d="M9.1 8.1 L13.7 12.7 C15.1 14.1 15.1 16.3 13.7 17.7 C12.3 19.1 10.1 19.1 8.7 17.7 L5.7 14.7 C3.8 12.8 3.8 9.8 5.7 7.9 L11.2 2.4 C13 0.6 15.8 0.6 17.6 2.4 C19.4 4.2 19.4 7 17.6 8.8 L12.5 13.9"
      fill="none"
      stroke={active ? 'rgba(244,240,232,0.86)' : 'rgba(244,240,232,0.62)'}
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="5.7" cy="14.7" r="1.05" fill={active ? 'rgba(244,240,232,0.52)' : 'rgba(244,240,232,0.32)'} />
    <circle cx="17.6" cy="2.4" r="1.05" fill={active ? 'rgba(122,184,200,0.74)' : 'rgba(244,240,232,0.34)'} />
  </svg>
);

export const CloseIcon = ({ size = 14, className, active = false }: CommonIconProps) => (
  <svg {...navSvg(size)} className={className}>
    <line
      x1="7"
      y1="7"
      x2="17"
      y2="17"
      stroke={active ? 'rgba(244,240,232,0.75)' : 'rgba(244,240,232,0.60)'}
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <line
      x1="17"
      y1="7"
      x2="7"
      y2="17"
      stroke={active ? 'rgba(244,240,232,0.75)' : 'rgba(244,240,232,0.60)'}
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <circle cx="7" cy="7" r="1.1" fill="rgba(244,240,232,0.40)" />
    <circle cx="17" cy="17" r="1.1" fill="rgba(244,240,232,0.40)" />
    <circle cx="17" cy="7" r="1.1" fill="rgba(244,240,232,0.40)" />
    <circle cx="7" cy="17" r="1.1" fill="rgba(244,240,232,0.40)" />
    <circle cx="12" cy="12" r="1.4" fill="rgba(244,240,232,0.18)" />
  </svg>
);

export const SearchClearIcon = ({ size = 14, className, active = false }: CommonIconProps) => (
  <svg {...navSvg(size)} className={className} viewBox="0 0 24 24">
    <path
      d="M7.4 12a4.6 4.6 0 0 1 4.6-4.6"
      fill="none"
      stroke={active ? 'rgba(244,240,232,0.42)' : 'rgba(244,240,232,0.3)'}
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    <line
      x1="9.2"
      y1="9.2"
      x2="14.8"
      y2="14.8"
      stroke={active ? 'rgba(244,240,232,0.78)' : 'rgba(244,240,232,0.58)'}
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <line
      x1="14.8"
      y1="9.2"
      x2="9.2"
      y2="14.8"
      stroke={active ? 'rgba(244,240,232,0.78)' : 'rgba(244,240,232,0.58)'}
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <circle cx="16.6" cy="8.3" r="1.05" fill={active ? 'rgba(244,240,232,0.56)' : 'rgba(244,240,232,0.38)'} />
    <circle cx="12" cy="12" r="1.2" fill="rgba(244,240,232,0.14)" />
  </svg>
);

export const SoundOnIcon = ({ size = 14, className }: CommonIconProps) => (
  <svg {...navSvg(size)} className={className}>
    <circle cx="5.75" cy="12" r="1.55" fill="rgba(244,240,232,0.68)" />
    <path d="M7.6 8.15 C10.65 8.15 13 9.85 13 12 C13 14.15 10.65 15.85 7.6 15.85" stroke="rgba(244,240,232,0.46)" strokeWidth="1.5" fill="none" strokeLinecap="round" />
    <path d="M9.25 5.9 C13.9 5.9 17.35 8.45 17.35 12 C17.35 15.55 13.9 18.1 9.25 18.1" stroke="rgba(244,240,232,0.3)" strokeWidth="1.5" fill="none" strokeLinecap="round" />
  </svg>
);

export const SoundOffIcon = ({ size = 14, className }: CommonIconProps) => (
  <svg {...navSvg(size)} className={className}>
    <circle cx="5.75" cy="12" r="1.55" fill="rgba(244,240,232,0.34)" />
    <line x1="7.8" y1="12" x2="17.4" y2="12" stroke="rgba(244,240,232,0.3)" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="15.3" y1="9.2" x2="19.2" y2="14.8" stroke="rgba(244,240,232,0.48)" strokeWidth="1.5" strokeLinecap="round" />
    <line x1="19.2" y1="9.2" x2="15.3" y2="14.8" stroke="rgba(244,240,232,0.48)" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="15.3" cy="9.2" r="1.05" fill="rgba(244,240,232,0.30)" />
    <circle cx="19.2" cy="9.2" r="1.05" fill="rgba(244,240,232,0.30)" />
    <circle cx="15.3" cy="14.8" r="1.05" fill="rgba(244,240,232,0.30)" />
    <circle cx="19.2" cy="14.8" r="1.05" fill="rgba(244,240,232,0.30)" />
  </svg>
);

export const CalendarIcon = ({ size = 16, className }: CommonIconProps) => (
  <svg {...navSvg(size)} className={className}>
    <rect x="3" y="5" width="18" height="16" rx="3" stroke="rgba(244,240,232,0.33)" strokeWidth="1.2" fill="none" />
    <line x1="3" y1="9.5" x2="21" y2="9.5" stroke="rgba(244,240,232,0.48)" strokeWidth="1.1" />
    <line x1="8" y1="2.5" x2="8" y2="7" stroke="rgba(244,240,232,0.38)" strokeWidth="1.3" strokeLinecap="round" />
    <line x1="16" y1="2.5" x2="16" y2="7" stroke="rgba(244,240,232,0.38)" strokeWidth="1.3" strokeLinecap="round" />
    <circle cx="3" cy="5" r="1.0" fill="rgba(244,240,232,0.26)" />
    <circle cx="21" cy="5" r="1.0" fill="rgba(244,240,232,0.26)" />
    <rect x="10" y="13" width="4" height="4" rx="1" fill="rgba(232,201,106,0.38)" />
  </svg>
);

export const DeleteIcon = ({ size = 16, className }: CommonIconProps) => (
  <svg {...navSvg(size)} className={className}>
    <path d="M5 5 L12 12" stroke="rgba(244,240,232,0.28)" strokeWidth="1.0" strokeLinecap="round" strokeDasharray="1.5 2" />
    <path d="M19 5 L12 12" stroke="rgba(244,240,232,0.28)" strokeWidth="1.0" strokeLinecap="round" strokeDasharray="1.5 2" />
    <path d="M5 19 L12 12" stroke="rgba(244,240,232,0.28)" strokeWidth="1.0" strokeLinecap="round" strokeDasharray="1.5 2" />
    <path d="M19 19 L12 12" stroke="rgba(244,240,232,0.28)" strokeWidth="1.0" strokeLinecap="round" strokeDasharray="1.5 2" />
    <circle cx="5" cy="5" r="1.1" fill="rgba(244,240,232,0.32)" />
    <circle cx="19" cy="5" r="1.1" fill="rgba(244,240,232,0.32)" />
    <circle cx="5" cy="19" r="1.1" fill="rgba(244,240,232,0.32)" />
    <circle cx="19" cy="19" r="1.1" fill="rgba(244,240,232,0.32)" />
    <circle cx="12" cy="12" r="1.7" fill="rgba(244,240,232,0.52)" />
  </svg>
);

export const CheckSuccessIcon = ({ size = 14, className }: CommonIconProps) => (
  <svg {...navSvg(size)} className={className}>
    <polyline points="4,13 9,18 20,6" stroke="rgba(138,184,122,0.75)" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="4" cy="13" r="1.1" fill="rgba(138,184,122,0.48)" />
    <circle cx="20" cy="6" r="1.4" fill="var(--accent-e)" opacity="0.88" />
  </svg>
);

export const QuietHoursIcon = ({ size = 16, className }: CommonIconProps) => (
  <svg {...navSvg(size)} className={className}>
    <circle cx="12" cy="12" r="7.9" stroke="currentColor" strokeOpacity="0.42" strokeWidth="1.05" fill="none" />
    <path d="M12 7.7v4.6l3 1.8" stroke="currentColor" strokeOpacity="0.92" strokeWidth="1.45" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="12" cy="12" r="1.2" fill="currentColor" fillOpacity="0.86" />
    <circle cx="16.9" cy="7.7" r="1.05" fill="currentColor" fillOpacity="0.52" />
  </svg>
);

// Support & Legal utilities (astral grammar variants)
export const FaqIcon = ({ size = 16, className, active = false }: CommonIconProps) => (
  <svg {...navSvg(size)} className={className}>
    <circle cx="12" cy="12" r="8.2" stroke={active ? 'rgba(168,159,212,0.46)' : 'rgba(244,240,232,0.20)'} strokeWidth="0.9" />
    <path d="M9 9.8 C9 8.1 10.2 7 12.1 7 C13.8 7 15 8 15 9.4 C15 10.7 14.1 11.5 12.9 12.2 C12.2 12.6 11.9 13 11.9 13.8"
      stroke={active ? 'rgba(168,159,212,0.86)' : 'rgba(244,240,232,0.62)'} strokeWidth="1.25" fill="none" strokeLinecap="round" />
    <circle cx="12" cy="16.4" r="1.2" fill={active ? 'rgba(168,159,212,0.84)' : 'rgba(244,240,232,0.58)'} />
    <circle cx="15.6" cy="9.1" r="1.0" fill={active ? 'rgba(168,159,212,0.52)' : 'rgba(244,240,232,0.30)'} />
  </svg>
);

export const SupportBeaconIcon = ({ size = 16, className, active = false }: CommonIconProps) => (
  <svg {...navSvg(size)} className={className}>
    <circle cx="12" cy="12" r="7.8" stroke={active ? 'rgba(122,184,200,0.38)' : 'rgba(244,240,232,0.18)'} strokeWidth="0.85" />
    <circle cx="12" cy="12" r="1.4" fill={active ? 'rgba(122,184,200,0.88)' : 'rgba(244,240,232,0.62)'} />
    <path d="M12 10 C14.5 10 16.5 11 18.3 12.7" stroke={active ? 'rgba(122,184,200,0.72)' : 'rgba(244,240,232,0.42)'} strokeWidth="1.2" fill="none" strokeLinecap="round" />
    <path d="M12 7.8 C15.4 7.8 18 9.2 20.1 11.3" stroke={active ? 'rgba(122,184,200,0.44)' : 'rgba(244,240,232,0.24)'} strokeWidth="1.0" fill="none" strokeLinecap="round" />
    <circle cx="18.3" cy="12.7" r="1.1" fill={active ? 'rgba(122,184,200,0.72)' : 'rgba(244,240,232,0.44)'} />
  </svg>
);

export const TermsLedgerIcon = ({ size = 16, className, active = false }: CommonIconProps) => (
  <svg {...navSvg(size)} className={className}>
    <rect x="5.1" y="5" width="13.8" height="14" rx="2.2" stroke={active ? 'rgba(232,201,106,0.56)' : 'rgba(244,240,232,0.34)'} strokeWidth="1.1" fill="none" />
    <line x1="8.3" y1="8.5" x2="16.2" y2="8.5" stroke={active ? 'rgba(232,201,106,0.52)' : 'rgba(244,240,232,0.36)'} strokeWidth="1.0" strokeLinecap="round" />
    <line x1="8.3" y1="11.6" x2="15" y2="11.6" stroke={active ? 'rgba(232,201,106,0.44)' : 'rgba(244,240,232,0.28)'} strokeWidth="0.95" strokeLinecap="round" />
    <line x1="8.3" y1="14.7" x2="14.2" y2="14.7" stroke={active ? 'rgba(232,201,106,0.36)' : 'rgba(244,240,232,0.22)'} strokeWidth="0.9" strokeLinecap="round" />
    <circle cx="18.9" cy="8.5" r="1.1" fill={active ? 'rgba(232,201,106,0.82)' : 'rgba(244,240,232,0.56)'} />
    <circle cx="5.1" cy="5" r="1.0" fill={active ? 'rgba(232,201,106,0.42)' : 'rgba(244,240,232,0.30)'} />
  </svg>
);

// Family G
export const AiModeIcon = makeIcon('G1');
export const ManualModeIcon = makeIcon('G2');
export const PreferenceFilterIcon = makeIcon('G3');
export const YearStudyIcon = makeIcon('G4');
export const AgePriorityIcon = makeIcon('G5');
export const InterestsClusterIcon = makeIcon('G6');
export const AiConsentOnIcon = makeIcon('G7');
export const AiConsentOffIcon = makeIcon('G8');

// Family H
export const TeaNavIcon = makeIcon('H1');
export const AnonymousPostIcon = makeIcon('H2');
export const IdentityPostIcon = makeIcon('H3');
export const HotScoreIcon = makeIcon('H4');
export const TeaUpvoteIcon = makeIcon('H5');
export const CommentThreadIcon = makeIcon('H6');
export const GifAttachIcon = makeIcon('H7');
export const ImageAttachIcon = makeIcon('H8');
export const ReportIcon = makeIcon('H9');
export const BlockIcon = makeIcon('H10');
export const MuteActionIcon = makeIcon('H11');
export const ModerationShieldIcon = makeIcon('H12');
export const StrikeWarningIcon = makeIcon('H13');
export const BanStateIcon = makeIcon('H14');

// Family I
export const PoolABadgeIcon = makeIcon('I1');
export const PoolBBadgeIcon = makeIcon('I2');
export const IntentFriendshipIcon = makeIcon('I3');
export const IntentDatingIcon = makeIcon('I4');
export const IntentStudyIcon = makeIcon('I5');
export const ChatThemeRomanticIcon = makeIcon('I6');
export const ChatThemeFriendshipIcon = makeIcon('I7');
export const ChatThemeStudyIcon = makeIcon('I8');

// Family J
export const ShiftProposalIcon = makeIcon('J1');
export const ShiftPendingIcon = makeIcon('J2');
export const ShiftAcceptedIcon = makeIcon('J3');
export const ShiftDeclinedIcon = makeIcon('J4');
export const ShiftCancelledIcon = makeIcon('J5');

// Family K
export const RouteLockedIcon = makeIcon('K1');
export const RouteUnlockedIcon = makeIcon('K2');
export const WalkingPathIcon = makeIcon('K3');
export const DistanceMarkerIcon = makeIcon('K4');
export const HostelNodeIcon = makeIcon('K5');

// Family L
export const StudySessionStartIcon = makeIcon('L1');
export const TopicExchangeIcon = makeIcon('L2');
export const ExamTimerIcon = makeIcon('L3');
export const StudyAutoCloseIcon = makeIcon('L4');
export const StudyExtendIcon = makeIcon('L5');
export const StudyRematchIcon = makeIcon('L6');

// Family M
export const AvatarOrbIcon = makeIcon('M1');
export const AvatarAnimateIcon = makeIcon('M2');
export const AvatarTraitSkinIcon = makeIcon('M3');
export const AvatarTraitHairIcon = makeIcon('M4');
export const AvatarTraitSpecsIcon = makeIcon('M5');
export const AvatarTraitOutfitIcon = makeIcon('M6');
export const AvatarApplyIcon = makeIcon('M7');
export const AvatarRegenerateIcon = makeIcon('M8');

// Family N
export const TemporaryRetentionIcon = makeIcon('N1');
export const PrivacyScopeIcon = makeIcon('N2');
export const SafetyPolicyIcon = makeIcon('N3');

// Family Z (Deferred)
export const SpotifyConnectIcon = makeIcon('Z1');
export const MusicSyncStatusIcon = makeIcon('Z2');

export const CxV2Icons = {
  AiModeIcon,
  ManualModeIcon,
  PreferenceFilterIcon,
  YearStudyIcon,
  AgePriorityIcon,
  InterestsClusterIcon,
  AiConsentOnIcon,
  AiConsentOffIcon,
  TeaNavIcon,
  AnonymousPostIcon,
  IdentityPostIcon,
  HotScoreIcon,
  TeaUpvoteIcon,
  CommentThreadIcon,
  GifAttachIcon,
  ImageAttachIcon,
  ReportIcon,
  BlockIcon,
  MuteActionIcon,
  ModerationShieldIcon,
  StrikeWarningIcon,
  BanStateIcon,
  PoolABadgeIcon,
  PoolBBadgeIcon,
  IntentFriendshipIcon,
  IntentDatingIcon,
  IntentStudyIcon,
  ChatThemeRomanticIcon,
  ChatThemeFriendshipIcon,
  ChatThemeStudyIcon,
  ShiftProposalIcon,
  ShiftPendingIcon,
  ShiftAcceptedIcon,
  ShiftDeclinedIcon,
  ShiftCancelledIcon,
  RouteLockedIcon,
  RouteUnlockedIcon,
  WalkingPathIcon,
  DistanceMarkerIcon,
  HostelNodeIcon,
  StudySessionStartIcon,
  TopicExchangeIcon,
  ExamTimerIcon,
  StudyAutoCloseIcon,
  StudyExtendIcon,
  StudyRematchIcon,
  AvatarOrbIcon,
  AvatarAnimateIcon,
  AvatarTraitSkinIcon,
  AvatarTraitHairIcon,
  AvatarTraitSpecsIcon,
  AvatarTraitOutfitIcon,
  AvatarApplyIcon,
  AvatarRegenerateIcon,
  TemporaryRetentionIcon,
  PrivacyScopeIcon,
  SafetyPolicyIcon,
  SpotifyConnectIcon,
  MusicSyncStatusIcon,
  PulseIcon,
  SignalsIcon,
  OrbitsIcon,
  MySignalIcon,
  BackIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  SearchIcon,
  OpenArrowIcon,
  CloseIcon,
  SoundOnIcon,
  SoundOffIcon,
  FaqIcon,
  SupportBeaconIcon,
  TermsLedgerIcon,
  CalendarIcon,
  DeleteIcon,
  CheckSuccessIcon,
  QuietHoursIcon,
} as const;

export type CxV2IconName = keyof typeof CxV2Icons;
