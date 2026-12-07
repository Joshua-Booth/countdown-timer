import { defineNamespace } from "#shared/i18n";

export const en = {
  timer: "Timer",
  stopwatch: "Stopwatch",
  settings: "Settings",
  notFound: "Page not found",
  notFoundDetail: "There's nothing at this address.",
  titleWith: "{{status}} · {{page}}",
  timeUp: "Time's up",
  showTimer: "Show the timer",
  stop: "Stop",
  skipToContent: "Skip to content",
} as const;

declare module "i18next" {
  interface ResourceNamespaceMap {
    app: typeof en;
  }
}

export const t = defineNamespace("app", en);
