export function formatUptime(seconds?: number) {
  if (!seconds || seconds < 0) return '—';
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export function StatusPill({ status }: { status?: string }) {
  const ok = status === 'ok';
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-medium border uppercase tracking-wider ${
        ok
          ? 'bg-[#14CA74]/15 text-[#14CA74] border-[#14CA74]/25'
          : 'bg-[#FF5A65]/15 text-[#FF5A65] border-[#FF5A65]/25'
      }`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${ok ? 'bg-[#14CA74]' : 'bg-[#FF5A65]'}`} />
      {status ?? 'unknown'}
    </span>
  );
}
