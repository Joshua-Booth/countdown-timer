import * as stylex from "@stylexjs/stylex";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html, HtmlSubscription } from "effect/ui/html";

import { screen, type TipKey } from "#widgets/screen";

import { type Lap, stopwatch, Stopwatch } from "#entities/stopwatch";

import { spokenParts, stopwatchFace } from "#shared/lib";
import { color, fontSize, lineHeight, space } from "#shared/tokens.stylex";
import { icons, ring, roundButton, sx, PressMethod } from "#shared/ui";

import { t } from "./copy.ts";

// The media queries, written out here because StyleX reads them from this
// file. `lint/__tests__/media-queries.test.ts` keeps every copy the same.
const wide = "@media (min-width: 900px) and (min-height: 600px)";
const wider = "@media (min-width: 1024px) and (min-height: 600px)";

export const StopwatchAction = Schema.Literals([
  "start",
  "pause",
  "lap",
  "reset",
]);
export type StopwatchAction = typeof StopwatchAction.Type;

export const StopwatchPageEvents = UiSchema.TaggedEnum({
  OpenedSettings: { method: PressMethod },
  Asked: { action: StopwatchAction },
});

export const StopwatchPageMessage = UiSchema.TaggedEnum({
  Pressed: { action: StopwatchAction },
  PressedPrimary: {},
  PressedSecondary: {},
  PressedSettings: { method: PressMethod },
  OpenedTip: { key: Schema.Literals(["back", "settings"]) },
  ClosedTip: {},
});
type Message = typeof StopwatchPageMessage.Type;
type H = Html.H<Message>;

const primaryOf = (state: Stopwatch): StopwatchAction =>
  stopwatch.status(state) === "running" ? "pause" : "start";

// Lap while it runs, and reset once it's stopped.
const secondaryOf = (state: Stopwatch): StopwatchAction | null => {
  const status = stopwatch.status(state);
  if (status === "running") return "lap";
  return status === "paused" ? "reset" : null;
};

const face = (h: H, ms: number) => {
  const { main, fraction } = stopwatchFace(ms);
  return [
    main,
    fraction !== "" && h.span.class(sx(styles.fraction)).children(fraction),
  ];
};

const lapFace = (ms: number) => {
  const { main, fraction } = stopwatchFace(ms);
  return main + fraction;
};

const spoken = (ms: number) => {
  const { hours, minutes, seconds } = spokenParts(ms, "down");
  return [
    hours > 0 && t("hours", { count: hours }),
    (hours > 0 || minutes > 0) && t("minutes", { count: minutes }),
    t("seconds", { count: seconds }),
  ]
    .filter((part) => part !== false)
    .join(" ");
};

const display = (h: H, state: Stopwatch, now: number) => {
  const elapsed = stopwatch.elapsed(state, now);
  return h.div.class(sx(styles.time)).children(
    h.p
      .attr("role", "timer")
      .attr("aria-label", spoken(elapsed))
      .class(sx(styles.digits))
      .children(...face(h, elapsed)),
    h.p
      .attr("role", "status")
      .class(sx(styles.status))
      .children(stopwatch.status(state) === "paused" ? t("paused") : "")
  );
};

const lapRow = (h: H, lap: Pick<Lap, "number" | "time" | "mark">) =>
  h.li
    .class(sx(styles.lap))
    .children(
      h.span
        .class(sx(styles.lapName))
        .children(t("lap", { number: lap.number })),
      lap.mark !== null &&
        h.span
          .class(
            sx(
              styles.mark,
              lap.mark === "fastest" ? styles.fastest : styles.slowest
            )
          )
          .children(lap.mark === "fastest" ? t("fastest") : t("slowest")),
      h.span.class(sx(styles.lapTime)).children(lapFace(lap.time))
    );

// While it's stopped with no laps done, before the first Start, after a
// reset or paused before the first lap, there are no laps to show.
const noLaps = (state: Stopwatch) =>
  stopwatch.laps(state).length === 0 && stopwatch.status(state) !== "running";

// Shown only beside the ring, which keeps the room for laps while there are
// none, so it says so.
const lapList = (h: H, state: Stopwatch, now: number) =>
  noLaps(state)
    ? h.p.class(sx(styles.noLaps)).children(t("noLaps"))
    : h.ol
        .class(sx(styles.lapList))
        .children(
          lapRow(h, { ...stopwatch.currentLap(state, now), mark: null }),
          ...stopwatch.laps(state).map((lap) => lapRow(h, lap))
        );

const laps = (h: H, state: Stopwatch, now: number) =>
  h.section
    .attr("aria-labelledby", "laps-title")
    .class(sx(styles.laps))
    .children(
      h.h2
        .attr("id", "laps-title")
        .class(sx(styles.lapsTitle))
        .children(t("laps")),
      lapList(h, state, now)
    );

const buttonsFor = (h: H, state: Stopwatch) => {
  const status = stopwatch.status(state);
  const left =
    status === "paused"
      ? roundButton(h, {
          tone: "restart",
          icon: icons.restart,
          label: t("reset"),
          onClick: StopwatchPageMessage.PressedSecondary(),
          keys: "R",
          hint: t("resetKey"),
        })
      : roundButton(h, {
          tone: "pause",
          icon: icons.lap,
          label: t("lapButton"),
          onClick: StopwatchPageMessage.PressedSecondary(),
          keys: "L",
          hint: t("lapKey"),
          disabled: status === "idle",
        });
  const right =
    status === "running"
      ? roundButton(h, {
          tone: "pause",
          icon: icons.pause,
          label: t("pause"),
          onClick: StopwatchPageMessage.PressedPrimary(),
          keys: "Space",
          hint: t("spaceKey"),
        })
      : roundButton(h, {
          tone: "start",
          icon: icons.play,
          nudge: true,
          label: status === "idle" ? t("start") : t("resume"),
          onClick: StopwatchPageMessage.PressedPrimary(),
          keys: "Space",
          hint: t("spaceKey"),
        });
  return { left, right };
};

const shortcuts = HtmlSubscription.shortcuts([
  { key: " ", message: StopwatchPageMessage.PressedPrimary() },
  { key: "l", message: StopwatchPageMessage.Pressed({ action: "lap" }) },
  { key: "r", message: StopwatchPageMessage.Pressed({ action: "reset" }) },
]);

export const StopwatchPage = Html.component({
  name: "StopwatchPage",
  props: Schema.Struct({
    stopwatch: Stopwatch,
    now: Schema.Finite,
    settingsOpen: Schema.Boolean,
  }),
  model: Schema.Struct({
    tip: Schema.NullOr(Schema.Literals(["back", "settings"])),
  }),
  message: StopwatchPageMessage,
  events: StopwatchPageEvents,
}).make({
  init: () => ({ tip: null }),
  update: {
    // A key only does what its button would: L laps a running stopwatch,
    // and R resets a stopped one.
    Pressed: ($, { action }) =>
      secondaryOf($.props.stopwatch) === action
        ? $.emit(StopwatchPageEvents.Asked({ action }))
        : $.model,
    PressedPrimary: ($) =>
      $.emit(
        StopwatchPageEvents.Asked({ action: primaryOf($.props.stopwatch) })
      ),
    PressedSecondary: ($) => {
      const action = secondaryOf($.props.stopwatch);
      return action === null
        ? $.model
        : $.emit(StopwatchPageEvents.Asked({ action }));
    },
    PressedSettings: ($, { method }) =>
      $.evolve({ tip: null }).emit(
        StopwatchPageEvents.OpenedSettings({ method })
      ),
    OpenedTip: ($, { key }) => $.evolve({ tip: key }),
    ClosedTip: ($) => $.evolve({ tip: null }),
  },
  subscriptions: () => [shortcuts],
  view: (h, model) => {
    const { stopwatch: state, now } = h.props;
    return screen(h, {
      title: t("title"),
      tab: "stopwatch",
      back: null,
      settings: {
        open: h.props.settingsOpen,
        onOpen: (method: PressMethod) =>
          StopwatchPageMessage.PressedSettings({ method }),
      },
      tips: {
        open: model.tip,
        onOpen: (key: TipKey) => StopwatchPageMessage.OpenedTip({ key }),
        onClose: () => StopwatchPageMessage.ClosedTip(),
      },
      body: {
        ring: ring(
          h,
          { fraction: stopwatch.fractionOfMinute(state, now), tone: "accent" },
          display(h, state, now)
        ),
        buttons: buttonsFor(h, state),
        panel: { content: laps(h, state, now), empty: noLaps(state) },
      },
    });
  },
});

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
  fraction: {
    fontSize: {
      default: fontSize.fraction,
      [wide]: fontSize.fractionWide,
    },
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
  // Beside the ring, the heading stays put and the list scrolls under it.
  laps: {
    display: { default: null, [wider]: "flex" },
    flexDirection: { default: null, [wider]: "column" },
    minHeight: { default: null, [wider]: 0 },
    width: { default: 311, [wide]: 360, [wider]: "100%" },
    marginInline: { default: "auto", [wider]: 0 },
  },
  lapsTitle: {
    margin: 0,
    paddingBottom: space.sm,
    fontSize: fontSize.sm,
    fontWeight: 700,
    lineHeight: lineHeight.sm,
    letterSpacing: "0.02em",
    color: color.textMuted,
  },
  lapList: {
    minHeight: { default: null, [wider]: 0 },
    overflowY: { default: null, [wider]: "auto" },
    margin: 0,
    padding: 0,
    listStyle: "none",
    borderTopWidth: 0.33,
    borderTopStyle: "solid",
    borderTopColor: color.divider,
  },
  noLaps: {
    margin: 0,
    paddingBlock: space.md,
    borderTopWidth: 0.33,
    borderTopStyle: "solid",
    borderTopColor: color.divider,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
    color: color.textMuted,
  },
  lap: {
    display: "flex",
    alignItems: "baseline",
    gap: space.sm,
    paddingBlock: space.md,
    borderBottomWidth: 0.33,
    borderBottomStyle: "solid",
    borderBottomColor: color.divider,
    fontSize: fontSize.body,
    lineHeight: lineHeight.body,
  },
  lapName: {
    color: color.text,
  },
  mark: {
    fontSize: fontSize.xs,
    fontWeight: 700,
    lineHeight: lineHeight.xs,
    letterSpacing: "0.02em",
  },
  fastest: {
    color: color.labelStart,
  },
  slowest: {
    color: color.labelRestart,
  },
  lapTime: {
    marginInlineStart: "auto",
    fontVariantNumeric: "tabular-nums",
    color: color.text,
  },
});
