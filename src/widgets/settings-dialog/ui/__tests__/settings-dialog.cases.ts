import { Case } from "effect/ui/testing";

import { atUrl } from "#shared/testing";

import { SettingsDialog } from "../settings-dialog.ts";

const open = (sound: boolean) => ({
  props: { open: true, openMethod: "mouse" as const, sound },
  layer: atUrl("/"),
});

export const SettingsDialogCases = Case.make(SettingsDialog, {
  soundOn: open(true),
  soundOff: open(false),
});
