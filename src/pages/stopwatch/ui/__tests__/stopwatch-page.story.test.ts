import { describe, it } from "@effect/vitest";
import { Effect } from "effect";
import { Story } from "effect/ui/testing";

import { stopwatch } from "#entities/stopwatch";

import {
  StopwatchPage,
  StopwatchPageEvents as Events,
  StopwatchPageMessage as Msg,
} from "../stopwatch-page.ts";

const running = stopwatch.start(stopwatch.idle, 0);
const paused = stopwatch.pause(running, 5000);

const pageWith = (state: stopwatch.Stopwatch) =>
  Story.make(StopwatchPage, {
    stopwatch: state,
    now: 5000,
    settingsOpen: false,
  });

describe("StopwatchPage", () => {
  it.effect("starts, pauses and resumes from the big button", () =>
    Effect.gen(function* () {
      const steps: ReadonlyArray<
        readonly [stopwatch.Stopwatch, typeof Events.Type]
      > = [
        [stopwatch.idle, Events.Asked({ action: "start" })],
        [running, Events.Asked({ action: "pause" })],
        [paused, Events.Asked({ action: "start" })],
      ];
      for (const [state, event] of steps) {
        const s = yield* pageWith(state);
        s.send(Msg.PressedPrimary()).emitted(event);
      }
    })
  );

  it.effect(
    "laps while it runs, resets once paused, and does nothing idle",
    () =>
      Effect.gen(function* () {
        const live = yield* pageWith(running);
        live
          .send(Msg.PressedSecondary())
          .emitted(Events.Asked({ action: "lap" }));
        const stopped = yield* pageWith(paused);
        stopped
          .send(Msg.PressedSecondary())
          .emitted(Events.Asked({ action: "reset" }));
        const idle = yield* pageWith(stopwatch.idle);
        idle.send(Msg.PressedSecondary()).expectNone();
      })
  );
});
