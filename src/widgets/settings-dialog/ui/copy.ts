import { defineNamespace } from "#shared/i18n";

export const en = {
  title: "Settings",
  close: "Close",
  sound: "Sound",
  soundDescription: "Play a chime when the timer ends.",
} as const;

declare module "i18next" {
  interface ResourceNamespaceMap {
    "widgets/settings-dialog": typeof en;
  }
}

export const t = defineNamespace("widgets/settings-dialog", en);
