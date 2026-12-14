const AVATAR_PALETTES = [
  'bg-gradient-to-tr from-indigo-500 to-purple-600 text-white shadow-xs border-indigo-400/40',
  'bg-gradient-to-tr from-emerald-500 to-teal-600 text-white shadow-xs border-emerald-400/40',
  'bg-gradient-to-tr from-amber-500 to-orange-600 text-white shadow-xs border-amber-400/40',
  'bg-gradient-to-tr from-cyan-500 to-blue-600 text-white shadow-xs border-cyan-400/40',
  'bg-gradient-to-tr from-purple-500 to-pink-600 text-white shadow-xs border-purple-400/40',
  'bg-gradient-to-tr from-rose-500 to-red-600 text-white shadow-xs border-rose-400/40',
];

function hashName(name: string): number {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return hash;
}

function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return '?';
  const parts = cleaned.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

export interface AvatarProps {
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const sizeMap = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-7 w-7 text-xs font-semibold',
  md: 'h-9 w-9 text-xs font-bold',
  lg: 'h-12 w-12 text-sm font-bold',
  xl: 'h-16 w-16 text-lg font-bold',
};

export function Avatar({ name, size = 'md', className = '' }: AvatarProps) {
  const palette = AVATAR_PALETTES[hashName(name || 'u') % AVATAR_PALETTES.length];
  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center justify-center rounded-full border shrink-0 select-none ${palette} ${sizeMap[size]} ${className}`}
    >
      {getInitials(name)}
    </span>
  );
}
