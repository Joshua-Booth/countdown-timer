import { Schema } from "effect";

// Times are milliseconds since the epoch, from Effect's Clock, so a test can
// move them on with TestClock. A running timer keeps when it ends rather than
// how long it has left, so it stays right across a reload or a tab that slept.
export const Timer = Schema.TaggedUnion({
  Ready: {},
  Running: { duration: Schema.Finite, endsAt: Schema.Finite },
  Paused: { duration: Schema.Finite, left: Schema.Finite },
  Done: { duration: Schema.Finite, endedAt: Schema.Finite },
});
export type Timer = typeof Timer.Type;

export const ready: Timer = { _tag: "Ready" };

export const start = (duration: number, now: number): Timer => ({
  _tag: "Running",
  duration,
  endsAt: now + duration,
});

export const pause = (timer: Timer, now: number): Timer =>
  timer._tag === "Running"
    ? {
        _tag: "Paused",
        duration: timer.duration,
        left: Math.max(0, timer.endsAt - now),
      }
    : timer;

export const resume = (timer: Timer, now: number): Timer =>
  timer._tag === "Paused"
    ? { _tag: "Running", duration: timer.duration, endsAt: now + timer.left }
    : timer;

// Runs the same time again from the top, from any state that has one.
export const restart = (timer: Timer, now: number): Timer =>
  timer._tag === "Ready" ? timer : start(timer.duration, now);

// Ends a running timer once its time has come. It ends when it was due, not
// when the tick that noticed arrived, so the overtime counts from then.
export const finish = (timer: Timer, now: number): Timer =>
  timer._tag === "Running" && now >= timer.endsAt
    ? { _tag: "Done", duration: timer.duration, endedAt: timer.endsAt }
    : timer;

export const left = (timer: Timer, now: number): number =>
  Timer.match(timer, {
    Ready: () => 0,
    Running: ({ endsAt }) => Math.max(0, endsAt - now),
    Paused: ({ left }) => left,
    Done: () => 0,
  });

// How much of the time is left, from 1 at the start to 0 at the end.
export const fractionLeft = (timer: Timer, now: number): number =>
  timer._tag === "Ready" || timer.duration <= 0
    ? 1
    : Math.min(1, left(timer, now) / timer.duration);

export const isTicking = (timer: Timer) =>
  timer._tag === "Running" || timer._tag === "Done";
