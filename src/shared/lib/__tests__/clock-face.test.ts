import { describe, expect, it } from "vitest";

import { countdownFace, spokenParts, stopwatchFace } from "../clock-face.ts";

describe("countdownFace", () => {
  it("shows minutes and seconds as the design writes them", () => {
    expect(countdownFace(389_000).main).toBe("06 : 29");
  });

  it("rounds up, so the first second shows the whole time and 00 : 00 means done", () => {
    expect(countdownFace(600_000).main).toBe("10 : 00");
    expect(countdownFace(599_001).main).toBe("10 : 00");
    expect(countdownFace(999).main).toBe("00 : 01");
    expect(countdownFace(0).main).toBe("00 : 00");
    expect(countdownFace(-5).main).toBe("00 : 00");
  });

  it("counts past an hour in minutes, as the field sets them", () => {
    expect(countdownFace(99 * 60_000 + 59_000).main).toBe("99 : 59");
  });
});

describe("stopwatchFace", () => {
  it("rounds down and shows hundredths", () => {
    expect(stopwatchFace(72_349)).toEqual({ main: "01 : 12", fraction: ".34" });
    expect(stopwatchFace(0)).toEqual({ main: "00 : 00", fraction: ".00" });
  });

  it("drops the hundredths and adds hours after an hour", () => {
    expect(stopwatchFace(3_723_450)).toEqual({
      main: "1 : 02 : 03",
      fraction: "",
    });
  });
});

describe("spokenParts", () => {
  it("splits a span into hours, minutes and seconds, rounding the way asked", () => {
    expect(spokenParts(3_723_400, "down")).toEqual({
      hours: 1,
      minutes: 2,
      seconds: 3,
    });
    expect(spokenParts(3_723_400, "up")).toEqual({
      hours: 1,
      minutes: 2,
      seconds: 4,
    });
  });
});
