import { defineNamespace } from "#shared/i18n";

export const en = {
  settings: "Settings",
  tabs: "Timer and stopwatch",
  timer: "Timer",
  stopwatch: "Stopwatch",
} as const;

declare module "i18next" {
  interface ResourceNamespaceMap {
    "widgets/screen": typeof en;
  }
}

export const t = defineNamespace("widgets/screen", en);
