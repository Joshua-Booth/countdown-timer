import { describe, it } from "@effect/vitest";
import { Effect } from "effect";
import { Story } from "effect/ui/testing";

import { type Setting, timer } from "#entities/timer";

import {
  TimerPage,
  TimerPageEvents as Events,
  TimerPageMessage as Msg,
} from "../timer-page.ts";

const minute = 60_000;
const setting: Setting = { minutes: 10, seconds: 0 };
const running = timer.start(10 * minute, 0);

const pageWith = (state: timer.Timer, set: Setting = setting) =>
  Story.make(TimerPage, {
    timer: state,
    setting: set,
    now: 0,
    settingsOpen: false,
  });

describe("TimerPage", () => {
  it.effect("asks for the next step of each state from the big button", () =>
    Effect.gen(function* () {
      const steps: ReadonlyArray<readonly [timer.Timer, typeof Events.Type]> = [
        [timer.ready, Events.Asked({ action: "start" })],
        [running, Events.Asked({ action: "pause" })],
        [timer.pause(running, minute), Events.Asked({ action: "resume" })],
        [
          timer.finish(running, 10 * minute),
          Events.Asked({ action: "cancel" }),
        ],
      ];
      for (const [state, event] of steps) {
        const s = yield* pageWith(state);
        s.send(Msg.PressedPrimary()).emitted(event);
      }
    })
  );

  it.effect("won't start with no time set", () =>
    Effect.gen(function* () {
      const s = yield* pageWith(timer.ready, { minutes: 0, seconds: null });
      s.send(Msg.PressedPrimary()).expectNone();
    })
  );

  it.effect("passes on each change to the time, keeping the other field", () =>
    Effect.gen(function* () {
      const s = yield* pageWith(timer.ready);
      s.send(Msg.ChangedMinutes({ value: 3 })).emitted(
        Events.ChangedSetting({ setting: { minutes: 3, seconds: 0 } })
      );
      s.send(Msg.ChangedSeconds({ value: null })).emitted(
        Events.ChangedSetting({ setting: { minutes: 10, seconds: null } })
      );
    })
  );

  it.effect("asks for the button's own action", () =>
    Effect.gen(function* () {
      const s = yield* pageWith(running);
      s.send(Msg.Pressed({ action: "restart" })).emitted(
        Events.Asked({ action: "restart" })
      );
    })
  );
});
