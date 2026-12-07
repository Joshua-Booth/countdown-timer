import { defineNamespace } from "#shared/i18n";

export const en = {
  title: "Settings",
  backToTimer: "Back to the timer",
  backToStopwatch: "Back to the stopwatch",
  sound: "Sound",
  soundDescription: "Play a chime when the timer ends.",
} as const;

declare module "i18next" {
  interface ResourceNamespaceMap {
    "pages/settings": typeof en;
  }
}

export const t = defineNamespace("pages/settings", en);
