// The digits a clock shows for a span of time. They're numbers, not words, so
// they live here rather than in a copy file.

const pad = (value: number) => String(value).padStart(2, "0");

export interface ClockFace {
  /** The main digits, such as "06 : 29" or "1 : 02 : 03". */
  readonly main: string;
  /** Hundredths, such as ".42", shown smaller. Empty when not wanted. */
  readonly fraction: string;
}

const join = (parts: ReadonlyArray<string>) => parts.join(" : ");

// A countdown shows whole seconds and rounds up, so it reads 10:00 for the
// whole first second and reaches 00:00 only when time is up.
export const countdownFace = (ms: number): ClockFace => {
  const total = Math.ceil(Math.max(0, ms) / 1000);
  return {
    main: join([pad(Math.floor(total / 60)), pad(total % 60)]),
    fraction: "",
  };
};

// A stopwatch rounds down and shows hundredths, until an hour has gone by.
export const stopwatchFace = (ms: number): ClockFace => {
  const hundredths = Math.floor(Math.max(0, ms) / 10);
  const seconds = Math.floor(hundredths / 100);
  const minutes = Math.floor(seconds / 60);
  if (minutes >= 60) {
    return {
      main: join([
        String(Math.floor(minutes / 60)),
        pad(minutes % 60),
        pad(seconds % 60),
      ]),
      fraction: "",
    };
  }
  return {
    main: join([pad(minutes), pad(seconds % 60)]),
    fraction: `.${pad(hundredths % 100)}`,
  };
};

// How a screen reader hears a span: whole minutes and seconds, as numbers
// for the copy to put into words.
export const spokenParts = (ms: number, round: "up" | "down") => {
  const total =
    round === "up"
      ? Math.ceil(Math.max(0, ms) / 1000)
      : Math.floor(Math.max(0, ms) / 1000);
  return {
    hours: Math.floor(total / 3600),
    minutes: Math.floor(total / 60) % 60,
    seconds: total % 60,
  };
};
