import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { Story } from "effect/ui/testing";

import {
  SettingsDialog,
  SettingsDialogEvents as Events,
  SettingsDialogMessage as Msg,
} from "../settings-dialog.ts";

const props = { open: true, openMethod: "keyboard" as const, sound: true };

describe("SettingsDialog", () => {
  it.effect("passes the sound switch on", () =>
    Effect.gen(function* () {
      const s = yield* Story.make(SettingsDialog, props);
      s.send(Msg.ToggledSound({ on: false })).emitted(
        Events.ChangedSound({ on: false })
      );
    })
  );

  it.effect("closes and shuts the close button's tip", () =>
    Effect.gen(function* () {
      const s = yield* Story.make(SettingsDialog, props);
      s.send(Msg.OpenedTip()).check(({ model }) =>
        expect(model.tip).toBe(true)
      );
      s.send(Msg.RequestedClose())
        .check(({ model }) => expect(model.tip).toBe(false))
        .emitted(Events.Closed());
    })
  );
});
