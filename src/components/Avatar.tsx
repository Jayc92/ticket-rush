import { Icon, type IconName } from './Icon';

interface AvatarProps {
  /** Stable seed (fan id) so the same fan always gets the same face. */
  seed: string;
  size?: 'md' | 'lg';
  label?: string;
}

/**
 * Deterministic CSS+SVG avatar. Derives a palette index (1-8) and a face
 * variant (fan-1…fan-8) from the seed so the same fan always looks the same.
 */
export function Avatar({ seed, size = 'lg', label }: AvatarProps): React.JSX.Element {
  const hash = hashSeed(seed);
  const paletteIdx = (hash % 8) + 1;
  const faceIdx = (Math.floor(hash / 8) % 8) + 1;
  const faceName = `fan-${faceIdx}` as IconName;

  return (
    <div
      className={`avatar avatar-${paletteIdx} avatar-${size}`}
      role="img"
      aria-label={label ?? 'Fan'}
    >
      <Icon name={faceName} />
    </div>
  );
}

function hashSeed(seed: string): number {
  let h = 5381;
  for (let i = 0; i < seed.length; i++) {
    h = ((h << 5) + h + seed.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}
