import { Effect, Layer, Option, Schema } from "effect";
import { KeyValueStore } from "effect/persistence";
import { Command } from "effect/ui";

import { Stopwatch, stopwatch } from "#entities/stopwatch";
import { defaultSetting, Setting, Timer, timer } from "#entities/timer";

// Everything a reload should bring back. A running timer keeps when it ends,
// so it carries on from the right place.
export const Saved = Schema.Struct({
  timer: Timer,
  setting: Setting,
  stopwatch: Stopwatch,
  sound: Schema.Boolean,
});
export type Saved = typeof Saved.Type;

const fresh: Saved = {
  timer: timer.ready,
  setting: defaultSetting,
  stopwatch: stopwatch.idle,
  sound: true,
};

const key = "timer:state";

const savedStore = Effect.map(KeyValueStore.KeyValueStore, (store) =>
  KeyValueStore.toSchemaStore(store, Saved)
);

// A saved state that no longer decodes, say from an older version, is
// dropped for a fresh one.
export const loadSaved = savedStore.pipe(
  Effect.flatMap((store) => store.get(key)),
  Effect.map(Option.getOrElse(() => fresh)),
  Effect.orElseSucceed(() => fresh)
);

export class SaveState extends Command.Service<SaveState>()("app/SaveState", {
  args: { saved: Saved },
}) {
  static readonly layer = this.toLayer(
    Effect.map(
      savedStore,
      (store) =>
        ({ saved }) =>
          Effect.ignore(store.set(key, saved))
    )
  );
}

// Reading localStorage throws where the browser blocks site storage. The app
// then forgets its state on reload instead of stopping.
export const browserStorage = KeyValueStore.layerStorage(
  () => localStorage
).pipe(Layer.catchCause(() => KeyValueStore.layerMemory));
