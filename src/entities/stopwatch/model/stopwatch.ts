import { Schema } from "effect";

// `banked` is the time from earlier runs, and `startedAt` when the current
// run began, so the elapsed time is right whenever it's read. `laps` holds the
// total at each press of Lap, oldest first.
export const Stopwatch = Schema.Struct({
  startedAt: Schema.NullOr(Schema.Finite),
  banked: Schema.Finite,
  laps: Schema.Array(Schema.Finite),
});
export type Stopwatch = typeof Stopwatch.Type;

export const idle: Stopwatch = { startedAt: null, banked: 0, laps: [] };

export type Status = "idle" | "running" | "paused";

export const status = ({ startedAt, banked, laps }: Stopwatch): Status => {
  if (startedAt !== null) return "running";
  return banked > 0 || laps.length > 0 ? "paused" : "idle";
};

export const elapsed = ({ startedAt, banked }: Stopwatch, now: number) =>
  startedAt === null ? banked : banked + Math.max(0, now - startedAt);

export const start = (stopwatch: Stopwatch, now: number): Stopwatch =>
  stopwatch.startedAt === null ? { ...stopwatch, startedAt: now } : stopwatch;

export const pause = (stopwatch: Stopwatch, now: number): Stopwatch =>
  stopwatch.startedAt === null
    ? stopwatch
    : { ...stopwatch, startedAt: null, banked: elapsed(stopwatch, now) };

export const lap = (stopwatch: Stopwatch, now: number): Stopwatch =>
  stopwatch.startedAt === null
    ? stopwatch
    : { ...stopwatch, laps: [...stopwatch.laps, elapsed(stopwatch, now)] };

export interface Lap {
  readonly number: number;
  readonly time: number;
  readonly total: number;
  /** Set on the quickest and slowest finished laps, once there are two. */
  readonly mark: "fastest" | "slowest" | null;
}

const marked = (laps: ReadonlyArray<Omit<Lap, "mark">>) => {
  if (laps.length < 2) return laps.map((row) => ({ ...row, mark: null }));
  const times = laps.map((row) => row.time);
  const fastest = Math.min(...times);
  const slowest = Math.max(...times);
  return laps.map((row) => {
    if (fastest === slowest) return { ...row, mark: null };
    if (row.time === fastest) return { ...row, mark: "fastest" as const };
    return { ...row, mark: row.time === slowest ? ("slowest" as const) : null };
  });
};

// The finished laps, newest first, as a lap list shows them.
export const laps = (stopwatch: Stopwatch): ReadonlyArray<Lap> =>
  marked(
    stopwatch.laps.map((total, i) => ({
      number: i + 1,
      time: total - (stopwatch.laps[i - 1] ?? 0),
      total,
    }))
  ).toReversed();

// The lap under way: the time since the last press of Lap.
export const currentLap = (stopwatch: Stopwatch, now: number) => {
  const total = elapsed(stopwatch, now);
  return {
    number: stopwatch.laps.length + 1,
    time: total - (stopwatch.laps.at(-1) ?? 0),
    total,
  };
};

// The ring goes round once a minute, like a second hand.
export const fractionOfMinute = (stopwatch: Stopwatch, now: number) =>
  (elapsed(stopwatch, now) % 60_000) / 60_000;
