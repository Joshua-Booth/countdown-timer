import { assert, describe, it } from "@effect/vitest";
import { Effect, Option } from "effect";
import { Component } from "effect/ui";
import { Story } from "effect/ui/testing";

import { stopwatch } from "#entities/stopwatch";
import { timer } from "#entities/timer";

import { AppRoute } from "#shared/routes";

import { Alarm, type AlarmAction } from "../alarm.ts";
import {
  AppMessage as Msg,
  AppNoDeps,
  TimeStopwatch,
  TimeTimer,
} from "../app.ts";
import { type Saved, SaveState } from "../storage.ts";

const minute = 60_000;
const route = Option.getOrThrow(AppRoute.parse("/"));
const fresh: Saved = {
  timer: timer.ready,
  setting: { minutes: 10, seconds: 0 },
  stopwatch: stopwatch.idle,
  sound: true,
};

const appAt = Effect.fn(function* (start: Partial<Saved> = {}, now = 0) {
  const s = yield* Story.make(AppNoDeps, {
    route,
    saved: { ...fresh, ...start },
    now,
  });
  // The sound and the saving do their work outside the model, so a step that
  // runs them settles them as soon as it has checked they ran. `alarm` names
  // the actions it settles so each step reads as what it expects.
  const alarm = (...actions: ReadonlyArray<AlarmAction>) => {
    for (let left = actions.length; left > 0; left--) {
      s.resolve(Alarm, Component.noop);
    }
  };
  const saved = () => s.resolve(SaveState, Component.noop);
  return { s, alarm, saved };
});

const save = (saved: Partial<Saved>) =>
  SaveState.make({ saved: { ...fresh, ...saved } });
const ring = (action: AlarmAction) => Alarm.make({ action });

describe("App timer", () => {
  it.effect(
    "reads the clock on Start, primes the sound, then starts from that time",
    () =>
      Effect.gen(function* () {
        const { s, alarm, saved } = yield* appAt();
        s.send(Msg.AskedTimer({ action: "start" })).expectExact(
          TimeTimer.make({ action: "start" }),
          ring("prime")
        );
        alarm("prime");
        s.resolve(
          TimeTimer,
          Msg.DidTimer({ action: "start", now: 1000 })
        ).expectExact(save({ timer: timer.start(10 * minute, 1000) }));
        saved();
        assert.deepStrictEqual(s.model.timer, timer.start(10 * minute, 1000));
      })
  );

  it.effect("rings once time is up, and saves that it ended", () =>
    Effect.gen(function* () {
      const running = timer.start(minute, 0);
      const { s, alarm, saved } = yield* appAt({ timer: running });
      s.send(Msg.Ticked({ now: 30_000 })).expectNone();
      assert.strictEqual(s.model.timer._tag, "Running");
      const done = timer.finish(running, minute);
      s.send(Msg.Finished({ now: minute + 20 })).expectExact(
        save({ timer: done }),
        ring("ring")
      );
      saved();
      alarm("ring");
      assert.deepStrictEqual(s.model.timer, done);
      s.send(Msg.Ticked({ now: minute + 500 })).expectNone();
    })
  );

  it.effect(
    "ends on a tick that finds the end already past, as after a sleep",
    () =>
      Effect.gen(function* () {
        const running = timer.start(minute, 0);
        const { s, alarm, saved } = yield* appAt({ timer: running });
        s.send(Msg.Ticked({ now: minute + 2000 })).expectExact(
          save({ timer: timer.finish(running, minute) }),
          ring("ring")
        );
        saved();
        alarm("ring");
      })
  );

  it.effect("stays quiet with the sound off", () =>
    Effect.gen(function* () {
      const running = timer.start(minute, 0);
      const { s, saved } = yield* appAt({ timer: running, sound: false });
      s.send(Msg.Finished({ now: minute })).expectExact(
        save({ sound: false, timer: timer.finish(running, minute) })
      );
      saved();
    })
  );

  it.effect(
    "doesn't ring for a timer that ended while the page was closed",
    () =>
      Effect.gen(function* () {
        const running = timer.start(minute, 0);
        const { s, saved } = yield* appAt({ timer: running }, 10 * minute);
        s.send(Msg.Finished({ now: 10 * minute })).expectExact(
          save({ timer: timer.finish(running, minute) })
        );
        saved();
        assert.strictEqual(s.model.timer._tag, "Done");
      })
  );

  it.effect("silences the alarm when restarted or stopped", () =>
    Effect.gen(function* () {
      const done = timer.finish(timer.start(minute, 0), minute);
      const { s, alarm, saved } = yield* appAt({ timer: done }, minute);
      s.send(Msg.AskedTimer({ action: "restart" })).expectExact(
        TimeTimer.make({ action: "restart" }),
        ring("prime"),
        ring("silence")
      );
      alarm("prime", "silence");
      s.resolve(
        TimeTimer,
        Msg.DidTimer({ action: "restart", now: 2 * minute })
      ).expectExact(save({ timer: timer.start(minute, 2 * minute) }));
      saved();
      s.send(Msg.AskedTimer({ action: "cancel" })).expectExact(
        TimeTimer.make({ action: "cancel" }),
        ring("silence")
      );
      alarm("silence");
      s.resolve(
        TimeTimer,
        Msg.DidTimer({ action: "cancel", now: 3 * minute })
      ).expectExact(save({}));
      saved();
      assert.deepStrictEqual(s.model.timer, timer.ready);
    })
  );

  it.effect("pauses and resumes from the time each press lands", () =>
    Effect.gen(function* () {
      const { s, alarm, saved } = yield* appAt({
        timer: timer.start(10 * minute, 0),
      });
      s.send(Msg.AskedTimer({ action: "pause" })).expectExact(
        TimeTimer.make({ action: "pause" })
      );
      s.resolve(
        TimeTimer,
        Msg.DidTimer({ action: "pause", now: 4 * minute })
      ).expectExact(
        save({
          timer: { _tag: "Paused", duration: 10 * minute, left: 6 * minute },
        })
      );
      saved();
      s.send(Msg.AskedTimer({ action: "resume" })).expectExact(
        TimeTimer.make({ action: "resume" }),
        ring("prime")
      );
      alarm("prime");
      s.resolve(
        TimeTimer,
        Msg.DidTimer({ action: "resume", now: 9 * minute })
      ).expectExact(
        save({
          timer: {
            _tag: "Running",
            duration: 10 * minute,
            endsAt: 15 * minute,
          },
        })
      );
      saved();
    })
  );

  it.effect(
    "saves a new time, and turning the sound off silences a ringing alarm",
    () =>
      Effect.gen(function* () {
        const { s, alarm, saved } = yield* appAt();
        const setting = { minutes: 2, seconds: 30 };
        s.send(Msg.ChangedSetting({ setting })).expectExact(save({ setting }));
        saved();
        s.send(Msg.ChangedSound({ on: false })).expectExact(
          save({ setting, sound: false }),
          ring("silence")
        );
        saved();
        alarm("silence");
      })
  );
});

describe("App stopwatch", () => {
  it.effect("starts, laps, pauses and resets from the clock", () =>
    Effect.gen(function* () {
      const { s, saved } = yield* appAt();
      const step = (
        action: "start" | "lap" | "pause" | "reset",
        now: number
      ) => {
        s.send(Msg.AskedStopwatch({ action })).expectExact(
          TimeStopwatch.make({ action })
        );
        s.resolve(TimeStopwatch, Msg.DidStopwatch({ action, now }));
        s.expectExact(save({ stopwatch: s.model.stopwatch }));
        saved();
      };
      step("start", 0);
      step("lap", 20_000);
      step("pause", 30_000);
      assert.deepStrictEqual(s.model.stopwatch, {
        startedAt: null,
        banked: 30_000,
        laps: [20_000],
      });
      step("reset", 40_000);
      assert.deepStrictEqual(s.model.stopwatch, stopwatch.idle);
    })
  );
});
