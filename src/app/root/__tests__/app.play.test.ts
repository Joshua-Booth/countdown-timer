import { assert, layer } from "@effect/vitest";
import { Effect, Layer } from "effect";
import { KeyValueStore } from "effect/persistence";
import { TestClock } from "effect/testing";
import { HtmlLocator, HtmlPlay } from "effect/ui/html/testing";
import { Locator, TestHost } from "effect/ui/testing";

import { atUrl } from "#shared/testing";

import { App, appProps } from "../app.ts";

const appAt = (url: string) =>
  Layer.merge(atUrl(url), KeyValueStore.layerMemory).pipe(
    Layer.provideMerge(TestHost.layer())
  );

const button = (name: string) => HtmlLocator.role("button", { name });
const time = (text: string) =>
  Locator.and(HtmlLocator.role("timer"), Locator.text(text));
const status = HtmlLocator.role("status");

// A running timer or stopwatch ticks 30 times a simulated second, each tick
// through the whole app. That takes real time, and more than vitest's 5 s
// when the machine is busy.
const ticking = 30_000;

layer(appAt("/"), { buildPerTest: true })("App timer", (it) => {
  it.effect(
    "counts down from the set time, pauses, resumes and ends",
    () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(App, appProps);
        // A minute, not the 10 the app starts with, as each second that runs
        // takes 30 ticks through the whole app and 10 minutes is too slow.
        yield* play.type(HtmlLocator.role("textbox", { name: "Minutes" }), "1");
        yield* play.click(button("Start"));
        yield* play.expect(time("01 : 00")).toExist();

        yield* TestClock.adjust("30500 millis");
        yield* TestHost.settle;
        yield* play.expect(time("00 : 30")).toExist();

        yield* play.click(button("Pause"));
        yield* play.expect(status).toHaveText("Paused");
        yield* TestClock.adjust("5 minutes");
        yield* TestHost.settle;
        yield* play.expect(time("00 : 30")).toExist();

        yield* play.click(button("Resume"));
        yield* TestClock.adjust("30 seconds");
        yield* TestHost.settle;
        yield* play.expect(status).toHaveText("Time's up");
        yield* play.expect(time("00 : 00")).toExist();

        yield* play.click(button("Stop"));
        yield* play
          .expect(HtmlLocator.role("textbox", { name: "Minutes" }))
          .toExist();
      }),
    ticking
  );

  it.effect(
    "keeps a running timer across a reload",
    () =>
      Effect.gen(function* () {
        const first = yield* HtmlPlay.make(App, appProps);
        yield* first.click(button("Start"));
        yield* TestHost.settle;
        yield* TestClock.adjust("1 minute");
        const props = yield* appProps;
        assert.strictEqual(props.saved.timer._tag, "Running");
        const second = yield* HtmlPlay.make(App, appProps);
        yield* second.expect(time("09 : 00")).toExist();
      }),
    ticking
  );

  it.effect("won't start from no time at all", () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(App, appProps);
      yield* play.type(HtmlLocator.role("textbox", { name: "Minutes" }), "0");
      yield* play.expect(button("Start")).toHaveAttribute("disabled", "");
    })
  );
});

layer(appAt("/stopwatch"), { buildPerTest: true })("App stopwatch", (it) => {
  it.effect(
    "runs, laps and resets",
    () =>
      Effect.gen(function* () {
        const play = yield* HtmlPlay.make(App, appProps);
        yield* play.click(button("Start"));
        yield* TestClock.adjust("12340 millis");
        yield* TestHost.settle;
        yield* play.click(button("Lap"));
        yield* play.expect(HtmlLocator.role("listitem")).toHaveCount(2);
        yield* play.click(button("Pause"));
        yield* play.expect(status).toHaveText("Paused");
        yield* play.click(button("Reset"));
        yield* play.expect(time("00 : 00.00")).toExist();
        yield* play.expect(HtmlLocator.role("listitem")).toHaveCount(0);
      }),
    ticking
  );
});
