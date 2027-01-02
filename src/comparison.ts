import { morningEnergy, names, START, type State } from "./core.ts";

export type Measure = "sleep" | "energy" | "work";
export type Reading = {
  date: string;
  sleep?: number;
  energy?: number;
  work?: number;
};

// Sleep belongs to the morning the person wakes up. Never turn a missing
// observation into zero; only a confirmed rest day counts as zero hours.
export function compareDays(s: State, dates: string[], goal = -1): Reading[] {
  const minutes = new Map<string, number>();
  for (const x of s.items) {
    if (
      x.kind !== "session" ||
      x.day < START ||
      !names[x.goal] ||
      !(x.value > 0)
    )
      continue;
    const prior = minutes.get(x.day) ?? 0;
    minutes.set(x.day, prior + (goal === -1 || x.goal === goal ? x.value : 0));
  }
  return dates.map((date) => {
    const d = s.days[date];
    const total = minutes.get(date);
    return {
      date,
      sleep: d?.sleep == null ? undefined : d.sleep / 60,
      energy: morningEnergy(d),
      work: total != null ? total / 60 : d?.zeroHours ? 0 : undefined,
    };
  });
}
export const minimumPairs = 7;
export function association(rows: Reading[], a: Measure, b: Measure) {
  const pairs = rows.flatMap((r) =>
    r[a] == null || r[b] == null ? [] : [[r[a], r[b]]],
  );
  const count = pairs.length;
  if (count < minimumPairs) return { count };
  const meanX = pairs.reduce((n, p) => n + p[0], 0) / count;
  const meanY = pairs.reduce((n, p) => n + p[1], 0) / count;
  let xx = 0,
    yy = 0,
    xy = 0;
  for (const [a, b] of pairs) {
    const x = a - meanX,
      y = b - meanY;
    xx += x * x;
    yy += y * y;
    xy += x * y;
  }
  if (xx < 1e-12 || yy < 1e-12) return { count };
  return { count, r: Math.min(1, Math.max(-1, xy / Math.sqrt(xx * yy))) };
}
