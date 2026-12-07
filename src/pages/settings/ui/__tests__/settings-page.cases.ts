import { Case } from "effect/ui/testing";

import { atUrl } from "#shared/testing";

import { SettingsPage } from "../settings-page.ts";

export const SettingsPageCases = Case.make(SettingsPage, {
  soundOn: {
    props: { sound: true, from: "timer" as const },
    layer: atUrl("/settings"),
  },
  soundOff: {
    props: { sound: false, from: "stopwatch" as const },
    layer: atUrl("/settings?from=stopwatch"),
  },
});
