import { StopwatchPageCases as Cases } from "./stopwatch-page.cases.ts";

import { fromCase } from "#.storybook/cases";
import preview from "#.storybook/preview";

const meta = preview.meta({
  title: "pages/StopwatchPage",
  parameters: { layout: "fullscreen" },
});

export const Idle = meta.story(fromCase(Cases.idle));
export const Running = meta.story(fromCase(Cases.running));
export const WithLaps = meta.story(fromCase(Cases.laps));
export const Paused = meta.story(fromCase(Cases.paused));
export const OverAnHour = meta.story(fromCase(Cases.overAnHour));
export const InALongerLanguage = meta.story({
  ...fromCase(Cases.laps),
  globals: { locale: "en-XA" },
});
