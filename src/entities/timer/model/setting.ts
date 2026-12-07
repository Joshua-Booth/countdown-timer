import { Schema } from "effect";

// The time picked on the set-time screen. A part is null while its field is
// empty, mid-edit, so the field can show nothing rather than a 00 the person
// is about to type over.
export const Setting = Schema.Struct({
  minutes: Schema.NullOr(Schema.Finite),
  seconds: Schema.NullOr(Schema.Finite),
});
export type Setting = typeof Setting.Type;

export const maxMinutes = 99;
export const maxSeconds = 59;

// Ten minutes, the time the 2020 design counts down from.
export const defaultSetting: Setting = { minutes: 10, seconds: 0 };

const clamp = (value: number | null, max: number) =>
  Math.min(max, Math.max(0, Math.trunc(value ?? 0)));

export const durationOf = ({ minutes, seconds }: Setting) =>
  (clamp(minutes, maxMinutes) * 60 + clamp(seconds, maxSeconds)) * 1000;
