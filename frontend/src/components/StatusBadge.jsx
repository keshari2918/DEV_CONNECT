const STYLES = {
  // Task statuses
  TODO: 'bg-[#EFECE8] text-stone-800',
  IN_PROGRESS: 'bg-[#1D4ED8] text-white',
  IN_REVIEW: 'bg-[#D97706] text-white',
  COMPLETED: 'bg-[#047857] text-white',
  BLOCKED: 'bg-[#E60023] text-white',
  // Priorities
  LOW: 'bg-stone-200 text-stone-800',
  MEDIUM: 'bg-sky-100 text-sky-900',
  HIGH: 'bg-amber-100 text-amber-900',
  URGENT: 'bg-[#E60023] text-white',
  // Submission / Review statuses
  PENDING: 'bg-[#D97706] text-white',
  APPROVED: 'bg-[#047857] text-white',
  CHANGES_REQUESTED: 'bg-[#E60023] text-white',
  // Project statuses
  ACTIVE: 'bg-[#D1FAE5] text-[#065F46]',
  ARCHIVED: 'bg-stone-200 text-stone-700',
  // Roles
  ADMIN: 'bg-[#111827] text-white',
  TEAM_LEADER: 'bg-[#6D28D9] text-white',
  LEADER: 'bg-[#6D28D9] text-white',
  DEVELOPER: 'bg-[#1D4ED8] text-white',
  REVIEWER: 'bg-[#047857] text-white',
};

export function StatusBadge({ value }) {
  if (!value) return null;
  const cls = STYLES[value] || 'bg-stone-200 text-stone-800';
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${cls}`}>
      {String(value).replace(/_/g, ' ')}
    </span>
  );
}
