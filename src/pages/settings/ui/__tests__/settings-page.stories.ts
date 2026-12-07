import { SettingsPageCases as Cases } from "./settings-page.cases.ts";

import { fromCase } from "#.storybook/cases";
import preview from "#.storybook/preview";

const meta = preview.meta({
  title: "pages/SettingsPage",
  parameters: { layout: "fullscreen" },
});

export const SoundOn = meta.story(fromCase(Cases.soundOn));
export const SoundOff = meta.story(fromCase(Cases.soundOff));
export const InALongerLanguage = meta.story({
  ...fromCase(Cases.soundOn),
  globals: { locale: "en-XA" },
});
