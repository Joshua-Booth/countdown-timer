import { AppCases as Cases } from "./app.cases.ts";

import { fromCase } from "#.storybook/cases";
import preview from "#.storybook/preview";

const meta = preview.meta({
  title: "app/App",
  parameters: { layout: "fullscreen" },
});

export const Timer = meta.story(fromCase(Cases.timer));
export const Stopwatch = meta.story(fromCase(Cases.stopwatch));
export const Settings = meta.story(fromCase(Cases.settings));
export const NotFound = meta.story(fromCase(Cases.notFound));
export const TimeUpOnTheStopwatch = meta.story(
  fromCase(Cases.timeUpOnStopwatch)
);
