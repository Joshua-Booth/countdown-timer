import * as stylex from "@stylexjs/stylex";
import { Effect, Schema } from "effect";
import { Mount, UiSchema } from "effect/ui";
import { Html, HtmlSubscription } from "effect/ui/html";
import { NumberField } from "effect/ui/kit";

import { screen, type TipKey } from "#widgets/screen";

import {
  durationOf,
  maxMinutes,
  maxSeconds,
  Setting,
  timer,
  Timer,
} from "#entities/timer";

import { countdownFace, spokenParts } from "#shared/lib";
import {
  color,
  focus,
  fontSize,
  lineHeight,
  radius,
  space,
} from "#shared/tokens.stylex";
import {
  icon,
  icons,
  ring,
  roundButton,
  states,
  sx,
  PressMethod,
} from "#shared/ui";

import { t } from "./copy.ts";

// The media queries, written out here because StyleX reads them from this
// file. `lint/__tests__/media-queries.test.ts` keeps every copy the same.
const wide = "@media (min-width: 900px) and (min-height: 600px)";

export const TimerAction = Schema.Literals([
  "start",
  "pause",
  "resume",
  "restart",
  "cancel",
]);
export type TimerAction = typeof TimerAction.Type;

export const TimerPageEvents = UiSchema.TaggedEnum({
  OpenedSettings: { method: PressMethod },
  Asked: { action: TimerAction },
  ChangedSetting: { setting: Setting },
});

export const TimerPageMessage = UiSchema.TaggedEnum({
  Pressed: { action: TimerAction },
  PressedPrimary: {},
  ChangedMinutes: { value: Schema.NullOr(Schema.Finite) },
  ChangedSeconds: { value: Schema.NullOr(Schema.Finite) },
  PressedSettings: { method: PressMethod },
  PressedChangeTime: { byKey: Schema.Boolean },
  FocusedMinutes: {},
  OpenedTip: { key: Schema.Literals(["back", "settings"]) },
  ClosedTip: {},
});
type Message = typeof TimerPageMessage.Type;
type H = Html.H<Message>;

// What the big button does: start a set time, pause a running one, resume
// a paused one, and once time's up, stop the alarm and set a new time.
const primary = (state: Timer): TimerAction => {
  switch (state._tag) {
    case "Ready":
      return "start";
    case "Running":
      return "pause";
    case "Paused":
      return "resume";
    case "Done":
      return "cancel";
  }
};

const spoken = (ms: number) => {
  const parts = spokenParts(ms, "up");
  const minutes = parts.hours * 60 + parts.minutes;
  const seconds = parts.seconds;
  return minutes === 0
    ? t("leftSeconds", { seconds: t("seconds", { count: seconds }) })
    : t("left", {
        minutes: t("minutes", { count: minutes }),
        seconds: t("seconds", { count: seconds }),
      });
};

const pressed = (action: TimerAction) => TimerPageMessage.Pressed({ action });

const status = (state: Timer) =>
  Timer.match(state, {
    Ready: () => "",
    Running: () => "",
    Paused: () => t("paused"),
    Done: () => t("timeUp"),
  });

const stepper = (h: H, shape: icons.IconShape) =>
  h.span.class(sx(styles.stepIcon)).children(icon(h, shape));

const field = (
  h: H,
  key: "minutes" | "seconds",
  value: number | null,
  max: number
) =>
  NumberField(h, {
    key,
    props: {
      value,
      min: 0,
      max,
      step: 1,
      format: { minimumIntegerDigits: 2, useGrouping: false },
      allowWheelScrub: true,
    },
    onEmit: {
      Updated: ({ value }) =>
        key === "minutes"
          ? TimerPageMessage.ChangedMinutes({ value })
          : TimerPageMessage.ChangedSeconds({ value }),
      Committed: () => undefined,
    },
    view: (part) =>
      part.root(h.span.class(sx(styles.field))).children(
        part
          .increment({ element: h.button.class(sx(styles.step, states.layer)) })
          .attr(
            "aria-label",
            key === "minutes" ? t("moreMinutes") : t("moreSeconds")
          )
          .children(stepper(h, icons.up)),
        part.input(
          h.input
            .attr(
              "aria-label",
              key === "minutes" ? t("minutesField") : t("secondsField")
            )
            .attr("autocomplete", "off")
            .attr("enterkeyhint", "go")
            .class(sx(styles.input))
            // Enter starts the timer from either field. A held Enter's repeats
            // are left alone: one that pressed Change the time lands here
            // once focus moves, and would start the timer again.
            .on(
              "keydown",
              ({ key, composing, repeat }) =>
                key === "Enter" && !composing && !repeat
                  ? TimerPageMessage.PressedPrimary()
                  : undefined,
              { preventDefault: true }
            )
        ),
        part
          .decrement({ element: h.button.class(sx(styles.step, states.layer)) })
          .attr(
            "aria-label",
            key === "minutes" ? t("fewerMinutes") : t("fewerSeconds")
          )
          .children(stepper(h, icons.down))
      ),
  });

// Puts focus in the Minutes field, the first in the group, once it's on the
// page, with its value selected as Tab would leave it, so typing replaces it.
// The field's own element already runs the kit's mount.
const FocusMinutes = Mount.make("FocusMinutes", {}, (group: HTMLElement) =>
  Effect.sync(() => {
    const minutes = group.querySelector("input");
    minutes?.focus();
    minutes?.select();
    return TimerPageMessage.FocusedMinutes();
  })
);

const setTime = (h: H, setting: Setting, focus: boolean) => {
  const group = h.div
    .attr("role", "group")
    .attr("aria-label", t("setTime"))
    .class(sx(styles.time, styles.setTime));
  return (focus ? group.onMount(FocusMinutes()) : group).children(
    field(h, "minutes", setting.minutes, maxMinutes),
    h.span.attr("aria-hidden", "true").class(sx(styles.colon)).children(":"),
    field(h, "seconds", setting.seconds, maxSeconds)
  );
};

const countdown = (h: H, state: Timer, now: number) => {
  const left = timer.left(state, now);
  return h.div.class(sx(styles.time)).children(
    h.p
      .attr("role", "timer")
      .attr("aria-label", spoken(left))
      .class(sx(styles.digits))
      .children(countdownFace(left).main),
    h.p
      .attr("role", "status")
      .class(sx(styles.status, state._tag === "Done" && styles.statusUp))
      .children(status(state))
  );
};

const buttonsFor = (h: H, state: Timer, canStart: boolean) => {
  const restart = roundButton(h, {
    tone: "restart",
    icon: icons.restart,
    label: t("restart"),
    onClick: pressed("restart"),
    keys: "R",
    hint: t("restartKey"),
  });
  return Timer.match(state, {
    Ready: () => ({
      one: roundButton(h, {
        tone: "start",
        icon: icons.play,
        nudge: true,
        label: t("start"),
        onClick: TimerPageMessage.PressedPrimary(),
        keys: "Space",
        hint: t("spaceKey"),
        disabled: !canStart,
      }),
    }),
    Running: () => ({
      left: restart,
      right: roundButton(h, {
        tone: "pause",
        icon: icons.pause,
        label: t("pause"),
        onClick: TimerPageMessage.PressedPrimary(),
        keys: "Space",
        hint: t("spaceKey"),
      }),
    }),
    Paused: () => ({
      left: restart,
      right: roundButton(h, {
        tone: "start",
        icon: icons.play,
        nudge: true,
        label: t("resume"),
        onClick: TimerPageMessage.PressedPrimary(),
        keys: "Space",
        hint: t("spaceKey"),
      }),
    }),
    Done: () => ({
      left: restart,
      right: roundButton(h, {
        tone: "pause",
        icon: icons.stop,
        label: t("stop"),
        onClick: TimerPageMessage.PressedPrimary(),
        keys: "Space",
        hint: t("spaceKey"),
      }),
    }),
  });
};

const shortcutsFor = (state: Timer) =>
  HtmlSubscription.shortcuts([
    { key: " ", message: TimerPageMessage.PressedPrimary() },
    ...(state._tag === "Ready"
      ? []
      : [{ key: "r", message: pressed("restart") }]),
  ]);

export const TimerPage = Html.component({
  name: "TimerPage",
  props: Schema.Struct({
    timer: Timer,
    setting: Setting,
    now: Schema.Finite,
    settingsOpen: Schema.Boolean,
  }),
  model: Schema.Struct({
    tip: Schema.NullOr(Schema.Literals(["back", "settings"])),
    // Set when Change the time is pressed from the keyboard. The button goes
    // as the time fields come back, so the Minutes field takes focus rather
    // than the page.
    focusMinutes: Schema.Boolean,
  }),
  message: TimerPageMessage,
  events: TimerPageEvents,
}).make({
  init: () => ({ tip: null, focusMinutes: false }),
  update: {
    // Another press before the set time is back means it won't need focus.
    Pressed: ($, { action }) =>
      $.evolve({ tip: null, focusMinutes: false }).emit(
        TimerPageEvents.Asked({ action })
      ),
    PressedPrimary: ($) => {
      const action = primary($.props.timer);
      const blocked = action === "start" && durationOf($.props.setting) === 0;
      return blocked
        ? $.model
        : $.evolve({ focusMinutes: false }).emit(
            TimerPageEvents.Asked({ action })
          );
    },
    ChangedMinutes: ($, { value }) =>
      $.emit(
        TimerPageEvents.ChangedSetting({
          setting: { ...$.props.setting, minutes: value },
        })
      ),
    ChangedSeconds: ($, { value }) =>
      $.emit(
        TimerPageEvents.ChangedSetting({
          setting: { ...$.props.setting, seconds: value },
        })
      ),
    PressedChangeTime: ($, { byKey }) =>
      $.evolve({ tip: null, focusMinutes: byKey }).emit(
        TimerPageEvents.Asked({ action: "cancel" })
      ),
    FocusedMinutes: ($) => $.evolve({ focusMinutes: false }),
    PressedSettings: ($, { method }) =>
      $.evolve({ tip: null }).emit(TimerPageEvents.OpenedSettings({ method })),
    OpenedTip: ($, { key }) => $.evolve({ tip: key }),
    ClosedTip: ($) => $.evolve({ tip: null }),
  },
  subscriptions: ({ props }) => [shortcutsFor(props.timer)],
  view: (h, model) => {
    const { timer: state, setting, now } = h.props;
    const ready = state._tag === "Ready";
    return screen(h, {
      title: t("title"),
      tab: "timer",
      back: ready
        ? null
        : {
            label: t("changeTime"),
            onPress: (byKey: boolean) =>
              TimerPageMessage.PressedChangeTime({ byKey }),
          },
      settings: {
        open: h.props.settingsOpen,
        onOpen: (method: PressMethod) =>
          TimerPageMessage.PressedSettings({ method }),
      },
      tips: {
        open: model.tip,
        onOpen: (key: TipKey) => TimerPageMessage.OpenedTip({ key }),
        onClose: () => TimerPageMessage.ClosedTip(),
      },
      body: {
        ring: ring(
          h,
          {
            fraction:
              ready || state._tag === "Done"
                ? 1
                : timer.fractionLeft(state, now),
            tone: state._tag === "Done" ? "restart" : "accent",
          },
          ready
            ? setTime(h, setting, model.focusMinutes)
            : countdown(h, state, now)
        ),
        buttons: buttonsFor(h, state, durationOf(setting) > 0),
      },
    });
  },
});

// The digits' baseline sits 17px under the ring's centre, as drawn. In ems
// of the 60px type, with Lato's ascent of 0.987 and a line height of 1, the
// line box starts 0.603em above the centre.
const styles = stylex.create({
  time: {
    position: "absolute",
    insetInline: 0,
    top: "calc(50% - 0.603em)",
    fontSize: { default: fontSize.display, [wide]: fontSize.displayWide },
    lineHeight: 1,
    textAlign: "center",
    color: color.text,
  },
  digits: {
    margin: 0,
    fontVariantNumeric: "tabular-nums",
    whiteSpace: "nowrap",
  },
  status: {
    // Under the digits: the line box above is 1em of the display type.
    position: "absolute",
    insetInline: 0,
    top: "100%",
    margin: 0,
    marginTop: space.md,
    fontSize: fontSize.label,
    fontWeight: 600,
    lineHeight: lineHeight.label,
    letterSpacing: "0.03em",
    color: color.labelPause,
  },
  statusUp: {
    color: color.labelRestart,
  },
  setTime: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    // The steppers stand above and below the digits, outside the line.
    top: "calc(50% - 0.603em - 44px)",
  },
  field: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
  },
  colon: {
    // A space's width either side, as in "06 : 29".
    minWidth: "0.62em",
    textAlign: "center",
    // Level with the digits, which sit between the steppers.
    transform: "translateY(-0.06em)",
  },
  input: {
    boxSizing: "content-box",
    width: "1.18em",
    height: "1em",
    padding: 0,
    borderWidth: 0,
    borderRadius: radius.md,
    backgroundColor: "transparent",
    color: "inherit",
    fontFamily: "inherit",
    fontSize: "inherit",
    lineHeight: 1,
    fontVariantNumeric: "tabular-nums",
    textAlign: "center",
    caretColor: color.accent,
    outline: {
      default: "none",
      ":focus-visible": `${focus.width} solid ${color.focus}`,
    },
    outlineOffset: 2,
  },
  step: {
    display: "grid",
    placeItems: "center",
    width: 56,
    height: 44,
    padding: 0,
    borderWidth: 0,
    borderRadius: radius.lg,
    backgroundColor: "transparent",
    color: color.textMuted,
    cursor: "pointer",
    opacity: { default: 1, ":is([data-disabled])": 0.35 },
  },
  stepIcon: {
    display: "grid",
    transform: "scale(0.8)",
  },
});
