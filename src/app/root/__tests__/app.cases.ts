import type { Saved } from "../storage.ts";

import { Layer, Option } from "effect";
import { KeyValueStore } from "effect/persistence";
import { Case } from "effect/ui/testing";

import { stopwatch } from "#entities/stopwatch";
import { timer } from "#entities/timer";

import { AppRoute } from "#shared/routes";
import { atUrl, designNow } from "#shared/testing";

import { App } from "../app.ts";

const minute = 60_000;
const fresh: Saved = {
  timer: timer.ready,
  setting: { minutes: 10, seconds: 0 },
  stopwatch: stopwatch.idle,
  sound: true,
};

const at = (url: string, saved: Partial<Saved> = {}) => ({
  props: {
    route: Option.getOrThrow(AppRoute.parse(url)),
    saved: { ...fresh, ...saved },
    now: designNow,
  },
  layer: Layer.merge(atUrl(url), KeyValueStore.layerMemory),
});

export const AppCases = Case.make(App, {
  timer: at("/"),
  stopwatch: at("/stopwatch"),
  settings: at("/settings?from=stopwatch"),
  notFound: at("/clock"),
  timeUpOnStopwatch: at("/stopwatch", {
    timer: timer.finish(timer.start(minute, designNow - minute), designNow),
  }),
});
