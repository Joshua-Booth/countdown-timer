import { TimerPageCases as Cases } from "./timer-page.cases.ts";

import { fromCase } from "#.storybook/cases";
import preview from "#.storybook/preview";

const meta = preview.meta({
  title: "pages/TimerPage",
  parameters: { layout: "fullscreen" },
});

export const Ready = meta.story(fromCase(Cases.ready));
export const ReadyWithNoTime = meta.story(fromCase(Cases.readyEmpty));
export const Running = meta.story(fromCase(Cases.running));
export const Paused = meta.story(fromCase(Cases.paused));
export const Done = meta.story(fromCase(Cases.done));
export const OverAnHour = meta.story(fromCase(Cases.overAnHour));
export const InALongerLanguage = meta.story({
  ...fromCase(Cases.running),
  globals: { locale: "en-XA" },
});
