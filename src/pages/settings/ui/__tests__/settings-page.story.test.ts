import { describe, it } from "@effect/vitest";
import { Effect } from "effect";
import { Story } from "effect/ui/testing";

import {
  SettingsPage,
  SettingsPageEvents as Events,
  SettingsPageMessage as Msg,
} from "../settings-page.ts";

describe("SettingsPage", () => {
  it.effect("passes the sound switch on", () =>
    Effect.gen(function* () {
      const s = yield* Story.make(SettingsPage, { sound: true, from: "timer" });
      s.send(Msg.ToggledSound({ on: false })).emitted(
        Events.ChangedSound({ on: false })
      );
    })
  );
});
