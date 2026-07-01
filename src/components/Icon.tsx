import type { SVGProps } from 'react';

/**
 * Inline SVG icon set. All icons are 24x24, single-color (currentColor),
 * with stroke-based geometry so weight stays consistent across sizes.
 *
 * Keep this file as the only icon source — components reference by name
 * so we never reintroduce emoji as primary UI icons.
 */
export type IconName =
  | 'ticket'
  | 'star'
  | 'star-outline'
  | 'coin'
  | 'trophy'
  | 'lock'
  | 'arrow-right'
  | 'arrow-left'
  | 'play'
  | 'close'
  | 'check'
  | 'cross'
  | 'spark'
  | 'flame'
  | 'crowd'
  | 'crown'
  | 'help'
  | 'wheelchair'
  | 'shield'
  | 'magnifier'
  | 'scanner'
  | 'bolt'
  | 'sign'
  | 'mobile'
  | 'graduation'
  | 'heart'
  | 'tools'
  | 'pin'
  | 'speech'
  | 'lightbulb'
  | 'sparkles'
  | 'clock'
  | 'warning'
  | 'face-chill'
  | 'face-normal'
  | 'face-stressed'
  | 'music-note'
  | 'mask'
  | 'disco'
  | 'tent'
  | 'basketball'
  | 'ferris'
  | 'mic'
  | 'stadium'
  | 'infinity'
  | 'fan-1'
  | 'fan-2'
  | 'fan-3'
  | 'fan-4'
  | 'fan-5'
  | 'fan-6'
  | 'fan-7'
  | 'fan-8';

interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'children'> {
  name: IconName;
  size?: number;
}

export function Icon({ name, size = 24, ...rest }: IconProps): React.JSX.Element {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    xmlns: 'http://www.w3.org/2000/svg',
    'aria-hidden': true as const,
    focusable: false as const,
    ...rest,
  };
  const s = {
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };

  switch (name) {
    case 'ticket':
      return (
        <svg {...common}>
          <path
            {...s}
            d="M3 9.5V8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v1.5a2 2 0 0 0 0 5V16a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1.5a2 2 0 0 0 0-5Z"
          />
          <path {...s} d="M12 7v2M12 11v2M12 15v2" strokeDasharray="0 0" />
        </svg>
      );
    case 'star':
      return (
        <svg {...common}>
          <path
            d="m12 3 2.7 5.47 6.04.88-4.37 4.26 1.03 6.01L12 16.77l-5.4 2.84 1.03-6.01L3.26 9.35l6.04-.88L12 3Z"
            fill="currentColor"
          />
        </svg>
      );
    case 'star-outline':
      return (
        <svg {...common}>
          <path
            {...s}
            d="m12 3 2.7 5.47 6.04.88-4.37 4.26 1.03 6.01L12 16.77l-5.4 2.84 1.03-6.01L3.26 9.35l6.04-.88L12 3Z"
          />
        </svg>
      );
    case 'coin':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" fill="currentColor" opacity="0.18" />
          <circle cx="12" cy="12" r="9" {...s} />
          <path {...s} d="M9.5 9h3.7a2 2 0 0 1 0 4H9.5m0 0v3h4.5" />
        </svg>
      );
    case 'trophy':
      return (
        <svg {...common}>
          <path {...s} d="M7 4h10v4a5 5 0 0 1-10 0V4Z" />
          <path {...s} d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3" />
          <path {...s} d="M10 14h4v3h-4zM9 20h6" />
        </svg>
      );
    case 'lock':
      return (
        <svg {...common}>
          <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" {...s} />
          <path {...s} d="M8 10.5V7a4 4 0 0 1 8 0v3.5" />
          <circle cx="12" cy="15.5" r="1.2" fill="currentColor" />
        </svg>
      );
    case 'arrow-right':
      return (
        <svg {...common}>
          <path {...s} d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      );
    case 'arrow-left':
      return (
        <svg {...common}>
          <path {...s} d="M19 12H5M11 6l-6 6 6 6" />
        </svg>
      );
    case 'play':
      return (
        <svg {...common}>
          <path d="M7 5.5v13a1 1 0 0 0 1.55.83l11-6.5a1 1 0 0 0 0-1.66l-11-6.5A1 1 0 0 0 7 5.5Z" fill="currentColor" />
        </svg>
      );
    case 'close':
      return (
        <svg {...common}>
          <path {...s} d="m6 6 12 12M18 6 6 18" />
        </svg>
      );
    case 'check':
      return (
        <svg {...common}>
          <path {...s} d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
      );
    case 'cross':
      return (
        <svg {...common}>
          <path {...s} d="m7 7 10 10M17 7 7 17" />
        </svg>
      );
    case 'spark':
      return (
        <svg {...common}>
          <path
            d="M12 3v5M12 16v5M3 12h5M16 12h5M5.6 5.6l3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'flame':
      return (
        <svg {...common}>
          <path
            d="M12 3c2 3 4 5 4 8a4 4 0 0 1-8 0c0-1 .5-2 1-3 0 2 1 3 2 3-.5-2 .5-5 1-8Z"
            fill="currentColor"
            opacity="0.95"
          />
        </svg>
      );
    case 'crowd':
      return (
        <svg {...common}>
          <circle cx="7" cy="9" r="2" {...s} />
          <circle cx="17" cy="9" r="2" {...s} />
          <circle cx="12" cy="7.5" r="2.2" {...s} />
          <path {...s} d="M3 19c.7-2.7 2.7-4 4-4M21 19c-.7-2.7-2.7-4-4-4M7 19c1-3.3 2.8-5 5-5s4 1.7 5 5" />
        </svg>
      );
    case 'crown':
      return (
        <svg {...common}>
          <path {...s} d="M3.5 8 7 13l5-7 5 7 3.5-5L19 18H5L3.5 8Z" />
          <circle cx="3.5" cy="8" r="1" fill="currentColor" />
          <circle cx="20.5" cy="8" r="1" fill="currentColor" />
          <circle cx="12" cy="6" r="1" fill="currentColor" />
        </svg>
      );
    case 'help':
      return (
        <svg {...common}>
          <path {...s} d="M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-9l-4 3v-3H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />
          <path {...s} d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .7-1 1.4M12 14.3v.2" />
        </svg>
      );
    case 'wheelchair':
      return (
        <svg {...common}>
          <circle cx="11" cy="5" r="1.6" fill="currentColor" />
          <path {...s} d="M9 8h1.5l1 4h4l2.5 5" />
          <circle cx="11" cy="16" r="4" {...s} />
          <path {...s} d="M11 12v4" />
        </svg>
      );
    case 'shield':
      return (
        <svg {...common}>
          <path {...s} d="M12 3 5 6v6c0 4 3 7 7 8 4-1 7-4 7-8V6l-7-3Z" />
          <path {...s} d="m9 12 2 2 4-4" />
        </svg>
      );
    case 'magnifier':
      return (
        <svg {...common}>
          <circle cx="11" cy="11" r="6" {...s} />
          <path {...s} d="m15.5 15.5 4 4" />
          <path {...s} d="M8 11h6" />
        </svg>
      );
    case 'scanner':
      return (
        <svg {...common}>
          <rect x="3" y="6" width="18" height="12" rx="2" {...s} />
          <path {...s} d="M6 6V4M9 6V4M15 6V4M18 6V4M6 20v-2M9 20v-2M15 20v-2M18 20v-2" />
          <path {...s} d="M3 12h18" stroke="currentColor" strokeWidth="2" />
        </svg>
      );
    case 'bolt':
      return (
        <svg {...common}>
          <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z" fill="currentColor" />
        </svg>
      );
    case 'sign':
      return (
        <svg {...common}>
          <path {...s} d="M4 5h11l4 3-4 3H4z" />
          <path {...s} d="M10 11v8M7 19h6" />
        </svg>
      );
    case 'mobile':
      return (
        <svg {...common}>
          <rect x="7" y="3" width="10" height="18" rx="2.5" {...s} />
          <path {...s} d="M10 6h4M11 18h2" />
        </svg>
      );
    case 'graduation':
      return (
        <svg {...common}>
          <path {...s} d="m12 4-9 4 9 4 9-4-9-4Z" />
          <path {...s} d="M6 10v3.5c0 1.5 3 3 6 3s6-1.5 6-3V10M20 9v4" />
        </svg>
      );
    case 'heart':
      return (
        <svg {...common}>
          <path
            d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10Z"
            fill="currentColor"
          />
        </svg>
      );
    case 'tools':
      return (
        <svg {...common}>
          <path {...s} d="M14 4a4 4 0 0 0 5 5l-9 9-4.5.5L6 14l8-9Z" />
          <path {...s} d="M13 7.5 16 10" />
        </svg>
      );
    case 'pin':
      return (
        <svg {...common}>
          <path {...s} d="M12 21s-6-6-6-11a6 6 0 1 1 12 0c0 5-6 11-6 11Z" />
          <circle cx="12" cy="10" r="2" {...s} />
        </svg>
      );
    case 'speech':
      return (
        <svg {...common}>
          <path {...s} d="M4 5h16a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H10l-4 3v-3H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z" />
          <path {...s} d="M8 10h8M8 13h5" />
        </svg>
      );
    case 'lightbulb':
      return (
        <svg {...common}>
          <path {...s} d="M9 17a4 4 0 1 1 6 0v1.5a1.5 1.5 0 0 1-1.5 1.5h-3A1.5 1.5 0 0 1 9 18.5V17Z" />
          <path {...s} d="M10 20h4M12 4v2M5 8l1.5 1.5M19 8l-1.5 1.5M4 13h2M18 13h2" />
        </svg>
      );
    case 'sparkles':
      return (
        <svg {...common}>
          <path d="M12 3v4M12 17v4M3 12h4M17 12h4" {...s} />
          <path d="M12 8.5 13.2 11l2.5 1.2-2.5 1.2L12 15.5l-1.2-2.6L8.3 12l2.5-1.2L12 8.5Z" fill="currentColor" />
        </svg>
      );
    case 'clock':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" {...s} />
          <path {...s} d="M12 7v5l3 2" />
        </svg>
      );
    case 'warning':
      return (
        <svg {...common}>
          <path {...s} d="M12 3.5 21 19H3L12 3.5Z" />
          <path {...s} d="M12 10v4M12 16.5v.2" />
        </svg>
      );
    case 'face-chill':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" {...s} />
          <path {...s} d="M9 14c.7.7 1.7 1.2 3 1.2s2.3-.5 3-1.2" />
          <path {...s} d="M9 10h.01M15 10h.01" strokeWidth="2.4" />
        </svg>
      );
    case 'face-normal':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" {...s} />
          <path {...s} d="M9 14.5h6" />
          <path {...s} d="M9 10h.01M15 10h.01" strokeWidth="2.4" />
        </svg>
      );
    case 'face-stressed':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" {...s} />
          <path {...s} d="M9 15c.7-.8 1.7-1.2 3-1.2s2.3.4 3 1.2" />
          <path {...s} d="M8 9.5l2 1M16 9.5l-2 1" />
        </svg>
      );
    case 'music-note':
      return (
        <svg {...common}>
          <path {...s} d="M9 17V5l10-2v12" />
          <circle cx="7" cy="17" r="2.2" {...s} />
          <circle cx="17" cy="15" r="2.2" {...s} />
        </svg>
      );
    case 'mask':
      return (
        <svg {...common}>
          <path {...s} d="M4 6h7v6a3.5 3.5 0 0 1-7 0V6ZM13 6h7v6a3.5 3.5 0 0 1-7 0V6Z" />
          <path {...s} d="M11 14c0 2 .5 4 1 5M13 14c0 2-.5 4-1 5" />
        </svg>
      );
    case 'disco':
      return (
        <svg {...common}>
          <circle cx="12" cy="13" r="6" {...s} />
          <path {...s} d="M12 7v12M6 13h12M8.4 8.4l7.2 9.2M15.6 8.4 8.4 17.6" />
          <path {...s} d="M12 4v2M9 4h6" />
        </svg>
      );
    case 'tent':
      return (
        <svg {...common}>
          <path {...s} d="M4 19 12 4l8 15H4Z" />
          <path {...s} d="M12 4v15M10 19l2-3 2 3" />
        </svg>
      );
    case 'basketball':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" {...s} />
          <path {...s} d="M3 12h18M12 3v18M5.6 5.6c2.4 2.4 2.4 10.4 0 12.8M18.4 5.6c-2.4 2.4-2.4 10.4 0 12.8" />
        </svg>
      );
    case 'ferris':
      return (
        <svg {...common}>
          <circle cx="12" cy="11" r="7" {...s} />
          <path {...s} d="M12 4v14M5 11h14M7 6l10 10M17 6 7 16" />
          <path {...s} d="M9 20h6M12 18v2" />
        </svg>
      );
    case 'mic':
      return (
        <svg {...common}>
          <rect x="9" y="3" width="6" height="11" rx="3" {...s} />
          <path {...s} d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6" />
        </svg>
      );
    case 'stadium':
      return (
        <svg {...common}>
          <ellipse cx="12" cy="14" rx="9" ry="5" {...s} />
          <path {...s} d="M3 9c0-2.5 4-4.5 9-4.5S21 6.5 21 9M3 14V9M21 14V9" />
          <path {...s} d="M7 14v-3M12 14v-3M17 14v-3" />
        </svg>
      );
    case 'infinity':
      return (
        <svg {...common}>
          <path
            {...s}
            d="M6.5 8a4 4 0 0 1 3.05 1.35L12 12l2.45 2.65A4 4 0 1 0 17.5 8a4 4 0 0 0-3.05 1.35L12 12l-2.45 2.65A4 4 0 1 1 6.5 16"
          />
        </svg>
      );

    /* --- Fan avatars: stylized faces for each scenario seed (1-8) --- */
    case 'fan-1':
      return (
        <svg {...common}>
          <circle cx="12" cy="11" r="4.5" fill="currentColor" />
          <path d="M5 21c0-3.5 3-6 7-6s7 2.5 7 6" fill="currentColor" />
          <path d="M7.5 8c1-2 3-3 4.5-3s3.5 1 4.5 3l-1 1.5H8.5L7.5 8Z" fill="currentColor" opacity="0.6" />
        </svg>
      );
    case 'fan-2':
      return (
        <svg {...common}>
          <circle cx="12" cy="11" r="4.5" fill="currentColor" />
          <path d="M5 21c0-3.5 3-6 7-6s7 2.5 7 6" fill="currentColor" />
          <path d="M6 9c2-4 10-4 12 0v1H6V9Z" fill="currentColor" opacity="0.6" />
          <path d="M6.5 9.5c1.5-1 3-1 4-1M17.5 9.5c-1.5-1-3-1-4-1" stroke="currentColor" strokeWidth="0.7" />
        </svg>
      );
    case 'fan-3':
      return (
        <svg {...common}>
          <circle cx="12" cy="11" r="4.5" fill="currentColor" />
          <path d="M5 21c0-3.5 3-6 7-6s7 2.5 7 6" fill="currentColor" />
          <path d="M7 8.5c0-3 2.5-4.5 5-4.5s5 1.5 5 4.5v1c-2-1-3-1.5-5-1.5s-3 .5-5 1.5v-1Z" fill="currentColor" opacity="0.55" />
        </svg>
      );
    case 'fan-4':
      return (
        <svg {...common}>
          <circle cx="12" cy="11" r="4.5" fill="currentColor" />
          <path d="M5 21c0-3.5 3-6 7-6s7 2.5 7 6" fill="currentColor" />
          <rect x="7" y="6" width="10" height="3" rx="1" fill="currentColor" opacity="0.6" />
          <rect x="9" y="4" width="6" height="3" rx="1" fill="currentColor" opacity="0.7" />
        </svg>
      );
    case 'fan-5':
      return (
        <svg {...common}>
          <circle cx="12" cy="11" r="4.5" fill="currentColor" />
          <path d="M5 21c0-3.5 3-6 7-6s7 2.5 7 6" fill="currentColor" />
          <path d="M7 9c1-3 8-3 10 0l-1 1H8L7 9Z" fill="currentColor" opacity="0.55" />
          <circle cx="9" cy="11" r="0.6" fill="#fff" />
          <circle cx="15" cy="11" r="0.6" fill="#fff" />
        </svg>
      );
    case 'fan-6':
      return (
        <svg {...common}>
          <circle cx="12" cy="11" r="4.5" fill="currentColor" />
          <path d="M5 21c0-3.5 3-6 7-6s7 2.5 7 6" fill="currentColor" />
          <path d="M6.5 8c.5-3 3-4.5 5.5-4.5s5 1.5 5.5 4.5l-2 1.5h-7L6.5 8Z" fill="currentColor" opacity="0.55" />
          <path d="M10 14c1 .5 3 .5 4 0" stroke="#fff" strokeWidth="0.8" strokeLinecap="round" />
        </svg>
      );
    case 'fan-7':
      return (
        <svg {...common}>
          <circle cx="12" cy="11" r="4.5" fill="currentColor" />
          <path d="M5 21c0-3.5 3-6 7-6s7 2.5 7 6" fill="currentColor" />
          <path d="M8 7c1-2 7-2 8 0v3H8V7Z" fill="currentColor" opacity="0.6" />
        </svg>
      );
    case 'fan-8':
      return (
        <svg {...common}>
          <circle cx="12" cy="11" r="4.5" fill="currentColor" />
          <path d="M5 21c0-3.5 3-6 7-6s7 2.5 7 6" fill="currentColor" />
          <path d="M6 11c-1-5 3-7 6-7s7 2 6 7v-1c-1-3-3-4-6-4s-5 1-6 4v1Z" fill="currentColor" opacity="0.55" />
        </svg>
      );

    default:
      return <svg {...common} />;
  }
}
