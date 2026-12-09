const AVATAR_TONES = [
  'bg-[#E60023] text-white',
  'bg-[#111827] text-white',
  'bg-[#1D4ED8] text-white',
  'bg-[#047857] text-white',
  'bg-[#D97706] text-white',
  'bg-[#6D28D9] text-white',
];

export function Avatar({ name = '?', size = 'md', showStatus = false }) {
  const initials = String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || '?';

  const hash = String(name)
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const tone = AVATAR_TONES[hash % AVATAR_TONES.length];

  const sizeCls =
    size === 'sm'
      ? 'h-7 w-7 text-[11px]'
      : size === 'lg'
        ? 'h-11 w-11 text-sm'
        : 'h-8 w-8 text-xs';

  return (
    <div className="relative inline-flex shrink-0">
      <div
        aria-hidden="true"
        className={`flex items-center justify-center rounded-full font-bold ${sizeCls} ${tone}`}
      >
        {initials}
      </div>
      {showStatus && (
        <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
      )}
    </div>
  );
}
