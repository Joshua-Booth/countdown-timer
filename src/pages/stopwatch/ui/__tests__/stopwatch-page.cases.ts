import { Case } from "effect/ui/testing";

import { stopwatch } from "#entities/stopwatch";

import { atUrl, designNow } from "#shared/testing";

import { StopwatchPage } from "../stopwatch-page.ts";

const now = designNow;
const started = now - 200_000;
const lapped = [31_420, 64_050, 92_880, 130_110, 161_700].reduce(
  (state, at) => stopwatch.lap(state, started + at),
  stopwatch.start(stopwatch.idle, started)
);

const at = (state: stopwatch.Stopwatch) => ({
  props: { stopwatch: state, now, settingsOpen: false },
  layer: atUrl("/stopwatch"),
});

export const StopwatchPageCases = Case.make(StopwatchPage, {
  idle: at(stopwatch.idle),
  running: at(stopwatch.start(stopwatch.idle, now - 72_340)),
  laps: at(lapped),
  paused: at(stopwatch.pause(lapped, now)),
  overAnHour: at(stopwatch.start(stopwatch.idle, now - 3_723_450)),
});
