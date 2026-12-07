import { describe, expect, it } from "vitest";

import * as timer from "../timer.ts";

const minute = 60_000;

describe("timer", () => {
  it("ends one duration after it starts", () => {
    expect(timer.start(10 * minute, 1000)).toEqual({
      _tag: "Running",
      duration: 10 * minute,
      endsAt: 1000 + 10 * minute,
    });
  });

  it("keeps the time left while paused, and ends that much after it resumes", () => {
    const paused = timer.pause(timer.start(10 * minute, 0), 3 * minute);
    expect(paused).toEqual({
      _tag: "Paused",
      duration: 10 * minute,
      left: 7 * minute,
    });
    expect(timer.left(paused, 99 * minute)).toBe(7 * minute);
    expect(timer.resume(paused, 20 * minute)).toEqual({
      _tag: "Running",
      duration: 10 * minute,
      endsAt: 27 * minute,
    });
  });

  it("leaves a timer that isn't running alone when paused, and one that isn't paused when resumed", () => {
    expect(timer.pause(timer.ready, 5)).toBe(timer.ready);
    const running = timer.start(minute, 0);
    expect(timer.resume(running, 5)).toBe(running);
  });

  it("restarts the whole duration from now, from any state but ready", () => {
    const paused = timer.pause(timer.start(10 * minute, 0), 4 * minute);
    expect(timer.restart(paused, 6 * minute)).toEqual(
      timer.start(10 * minute, 6 * minute)
    );
    const done = timer.finish(timer.start(minute, 0), minute);
    expect(timer.restart(done, 2 * minute)).toEqual(
      timer.start(minute, 2 * minute)
    );
    expect(timer.restart(timer.ready, 5)).toBe(timer.ready);
  });

  it("finishes only once its time has come, at the time it was due", () => {
    const running = timer.start(minute, 0);
    expect(timer.finish(running, minute - 1)).toBe(running);
    expect(timer.finish(running, minute + 900)).toEqual({
      _tag: "Done",
      duration: minute,
      endedAt: minute,
    });
    const paused = timer.pause(running, 10);
    expect(timer.finish(paused, 10 * minute)).toBe(paused);
  });

  it("counts the time left down to nothing, and never below", () => {
    const running = timer.start(minute, 0);
    expect(timer.left(running, 15_000)).toBe(45_000);
    expect(timer.left(running, 2 * minute)).toBe(0);
    expect(timer.left(timer.ready, 0)).toBe(0);
    expect(timer.left(timer.finish(running, minute), minute)).toBe(0);
  });

  it("gives the fraction left from 1 to 0", () => {
    const running = timer.start(10 * minute, 0);
    expect(timer.fractionLeft(running, 0)).toBe(1);
    expect(timer.fractionLeft(running, 3.52 * minute)).toBeCloseTo(0.648);
    expect(timer.fractionLeft(running, 11 * minute)).toBe(0);
    expect(timer.fractionLeft(timer.ready, 0)).toBe(1);
    expect(timer.fractionLeft(timer.start(0, 0), 0)).toBe(1);
  });

  it("ticks while running and once time is up, not while ready or paused", () => {
    const running = timer.start(minute, 0);
    expect(timer.isTicking(running)).toBe(true);
    expect(timer.isTicking(timer.finish(running, minute))).toBe(true);
    expect(timer.isTicking(timer.pause(running, 1))).toBe(false);
    expect(timer.isTicking(timer.ready)).toBe(false);
  });
});
