import { describe, expect, it } from "vitest";

import { defaultSetting, durationOf } from "../setting.ts";

describe("durationOf", () => {
  it("adds the minutes and seconds up in milliseconds", () => {
    expect(durationOf({ minutes: 6, seconds: 29 })).toBe(389_000);
    expect(durationOf(defaultSetting)).toBe(600_000);
  });

  it("reads an empty field as nothing", () => {
    expect(durationOf({ minutes: null, seconds: 30 })).toBe(30_000);
    expect(durationOf({ minutes: null, seconds: null })).toBe(0);
  });

  it("keeps each part within its field's range, in whole numbers", () => {
    expect(durationOf({ minutes: 120, seconds: 75 })).toBe(
      (99 * 60 + 59) * 1000
    );
    expect(durationOf({ minutes: -3, seconds: 1.7 })).toBe(1000);
  });
});
