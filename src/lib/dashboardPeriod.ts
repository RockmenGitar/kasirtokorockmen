export type DashPeriod = 'today' | 'week' | 'month' | 'all' | 'yesterday';

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

function inRange(iso: string | undefined, from: Date, to: Date): boolean {
  if (!iso) return false;
  const d = new Date(iso);
  return d >= from && d <= to;
}

/** Rentang untuk periode terpilih + periode pembanding sebelumnya. */
export function periodRange(period: DashPeriod): { from: Date; to: Date; prevFrom: Date; prevTo: Date } {
  const now = new Date();
  const today = startOfDay(now);
  const endOfToday = new Date(today.getTime() + 86_400_000 - 1);

  if (period === 'today') {
    return { from: today, to: endOfToday, prevFrom: new Date(today.getTime() - 86_400_000), prevTo: new Date(today.getTime() - 1) };
  }
  if (period === 'yesterday') {
    const y = new Date(today.getTime() - 86_400_000);
    return { from: y, to: new Date(today.getTime() - 1), prevFrom: new Date(today.getTime() - 2 * 86_400_000), prevTo: new Date(today.getTime() - 86_400_000 - 1) };
  }
  if (period === 'week') {
    const from = new Date(today.getTime() - 6 * 86_400_000);
    return { from, to: endOfToday, prevFrom: new Date(from.getTime() - 7 * 86_400_000), prevTo: new Date(from.getTime() - 1) };
  }
  if (period === 'month') {
    const from = new Date(now.getFullYear(), now.getMonth(), 1);
    const prevFrom = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return { from, to: endOfToday, prevFrom, prevTo: new Date(from.getTime() - 1) };
  }
  return { from: new Date(0), to: endOfToday, prevFrom: new Date(0), prevTo: new Date(0) };
}

export { inRange };
