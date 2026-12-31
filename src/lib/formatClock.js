/** Seconds as a running clock: 5025 -> "01:23:45" */
export function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return [h, m, s % 60].map((part) => String(part).padStart(2, '0')).join(':');
}
