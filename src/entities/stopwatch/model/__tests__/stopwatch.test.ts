import { describe, expect, it } from "vitest";

import * as stopwatch from "../stopwatch.ts";

const at = (
  ...steps: ReadonlyArray<readonly ["start" | "pause" | "lap", number]>
) =>
  steps.reduce(
    (state, [action, now]) => stopwatch[action](state, now),
    stopwatch.idle
  );

describe("stopwatch", () => {
  it("is idle until started, running while it runs and paused once stopped", () => {
    expect(stopwatch.status(stopwatch.idle)).toBe("idle");
    expect(stopwatch.status(at(["start", 0]))).toBe("running");
    expect(stopwatch.status(at(["start", 0], ["pause", 5]))).toBe("paused");
  });

  it("counts only the time it ran, across pauses", () => {
    const state = at(["start", 1000], ["pause", 4000], ["start", 10_000]);
    expect(stopwatch.elapsed(state, 12_000)).toBe(5000);
    expect(stopwatch.elapsed(stopwatch.pause(state, 12_000), 99_000)).toBe(
      5000
    );
  });

  it("ignores a second start, and a pause or lap while stopped", () => {
    const running = at(["start", 0]);
    expect(stopwatch.start(running, 50)).toBe(running);
    expect(stopwatch.pause(stopwatch.idle, 5)).toBe(stopwatch.idle);
    expect(stopwatch.lap(stopwatch.idle, 5)).toBe(stopwatch.idle);
  });

  it("lists the laps newest first, each with its own time", () => {
    const state = at(
      ["start", 0],
      ["lap", 20_000],
      ["lap", 35_000],
      ["lap", 60_000]
    );
    expect(
      stopwatch.laps(state).map(({ number, time }) => [number, time])
    ).toEqual([
      [3, 25_000],
      [2, 15_000],
      [1, 20_000],
    ]);
  });

  it("marks the fastest and slowest laps once there are two that differ", () => {
    const one = at(["start", 0], ["lap", 1000]);
    expect(stopwatch.laps(one).map((lap) => lap.mark)).toEqual([null]);
    const even = at(["start", 0], ["lap", 1000], ["lap", 2000]);
    expect(stopwatch.laps(even).map((lap) => lap.mark)).toEqual([null, null]);
    const three = at(
      ["start", 0],
      ["lap", 20_000],
      ["lap", 35_000],
      ["lap", 60_000]
    );
    expect(stopwatch.laps(three).map((lap) => lap.mark)).toEqual([
      "slowest",
      "fastest",
      null,
    ]);
  });

  it("times the lap under way from the last lap", () => {
    const state = at(["start", 0], ["lap", 20_000]);
    expect(stopwatch.currentLap(state, 26_000)).toEqual({
      number: 2,
      time: 6000,
      total: 26_000,
    });
  });

  it("goes round the ring once a minute", () => {
    const state = at(["start", 0]);
    expect(stopwatch.fractionOfMinute(state, 15_000)).toBe(0.25);
    expect(stopwatch.fractionOfMinute(state, 75_000)).toBe(0.25);
  });
});
