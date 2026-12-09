import { defineNamespace } from "#shared/i18n";

export const en = {
  title: "Stopwatch",
  start: "Start",
  pause: "Pause",
  resume: "Resume",
  reset: "Reset",
  lapButton: "Lap",
  paused: "Paused",
  laps: "Laps",
  noLaps: "No laps yet",
  lap: "Lap {{number}}",
  fastest: "Fastest",
  slowest: "Slowest",
  hours_one: "{{count}} hour",
  hours_other: "{{count}} hours",
  minutes_one: "{{count}} minute",
  minutes_other: "{{count}} minutes",
  seconds_one: "{{count}} second",
  seconds_other: "{{count}} seconds",
  spaceKey: "Space",
  lapKey: "L",
  resetKey: "R",
} as const;

declare module "i18next" {
  interface ResourceNamespaceMap {
    "pages/stopwatch": typeof en;
  }
}

export const t = defineNamespace("pages/stopwatch", en);
