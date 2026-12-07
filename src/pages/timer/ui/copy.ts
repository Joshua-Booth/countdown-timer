import { defineNamespace } from "#shared/i18n";

export const en = {
  title: "Timer",
  setTime: "Set the time",
  minutesField: "Minutes",
  secondsField: "Seconds",
  moreMinutes: "More minutes",
  fewerMinutes: "Fewer minutes",
  moreSeconds: "More seconds",
  fewerSeconds: "Fewer seconds",
  start: "Start",
  pause: "Pause",
  resume: "Resume",
  restart: "Restart",
  stop: "Stop",
  changeTime: "Change the time",
  paused: "Paused",
  timeUp: "Time's up",
  left: "{{minutes}} {{seconds}} left",
  leftSeconds: "{{seconds}} left",
  minutes_one: "{{count}} minute",
  minutes_other: "{{count}} minutes",
  seconds_one: "{{count}} second",
  seconds_other: "{{count}} seconds",
  spaceKey: "Space",
  restartKey: "R",
} as const;

declare module "i18next" {
  interface ResourceNamespaceMap {
    "pages/timer": typeof en;
  }
}

export const t = defineNamespace("pages/timer", en);
