export function getEndsInCountdown(endDate: string, nowMs = Date.now()): string {
  // Treat strings without explicit timezone as UTC (append 'Z' if missing)
  const normalized = /[Zz]$|[+-]\d{2}:?\d{2}$/.test(endDate) ? endDate : endDate + "Z";
  const endMs = new Date(normalized).getTime();

  if (!Number.isFinite(endMs)) {
    return "Ended";
  }

  const diff = endMs - nowMs;
  if (diff <= 0) return "Ended";

  const months = Math.floor(diff / (1000 * 60 * 60 * 24 * 30));
  const days = Math.floor(
    (diff % (1000 * 60 * 60 * 24 * 30)) / (1000 * 60 * 60 * 24),
  );
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((diff % (1000 * 60)) / 1000);

  if (months > 0) return `${months}m ${days}d`;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
}
