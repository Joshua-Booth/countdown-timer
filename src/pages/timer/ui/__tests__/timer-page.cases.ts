import { Case } from "effect/ui/testing";

import { timer } from "#entities/timer";

import { atUrl, designNow } from "#shared/testing";

import { TimerPage } from "../timer-page.ts";

const minute = 60_000;
const setting = { minutes: 10, seconds: 0 };
const now = designNow;
// The design's moment: 06 : 29 left of 10 minutes.
const running = timer.start(10 * minute, now - 211_000);

const at = (
  state: timer.Timer,
  extra: Partial<{ minutes: number | null; seconds: number | null }> = {}
) => ({
  props: {
    timer: state,
    setting: { ...setting, ...extra },
    now,
    settingsOpen: false,
  },
  layer: atUrl("/"),
});

export const TimerPageCases = Case.make(TimerPage, {
  ready: at(timer.ready),
  readyEmpty: at(timer.ready, { minutes: 0, seconds: 0 }),
  running: at(running),
  paused: at(timer.pause(running, now)),
  done: at(timer.finish(timer.start(10 * minute, now - 10 * minute), now)),
  overAnHour: at(timer.start(99 * minute + 59_000, now)),
});
