import * as stylex from "@stylexjs/stylex";
import { Clock, Duration, Effect, Schedule, Schema, Stream } from "effect";
import {
  Command,
  Component,
  Head,
  Router,
  Subscription,
  UiSchema,
} from "effect/ui";
import { Html, HtmlHead, HtmlSubscription } from "effect/ui/html";

import { StopwatchAction, StopwatchPage } from "#pages/stopwatch";
import { TimerAction, TimerPage } from "#pages/timer";

import { SettingsDialog } from "#widgets/settings-dialog";

import { Stopwatch, stopwatch } from "#entities/stopwatch";
import { durationOf, Setting, Timer, timer } from "#entities/timer";

import { currentDirection, currentLocale } from "#shared/i18n";
import { countdownFace, stopwatchFace } from "#shared/lib";
import { AppRoute } from "#shared/routes";
import {
  color,
  focus,
  fontSize,
  lineHeight,
  radius,
  space,
} from "#shared/tokens.stylex";
import { PressMethod, sx } from "#shared/ui";

import { Alarm, type AlarmAction } from "./alarm.ts";
import { t } from "./copy.ts";
import { loadSaved, Saved, SaveState } from "./storage.ts";

export const AppMessage = UiSchema.TaggedEnum({
  ChangedRoute: { route: AppRoute },
  ChangedVisibility: { visible: Schema.Boolean },
  Ticked: { now: Schema.Finite },
  Finished: { now: Schema.Finite },
  AskedTimer: { action: TimerAction },
  DidTimer: { action: TimerAction, now: Schema.Finite },
  AskedStopwatch: { action: StopwatchAction },
  DidStopwatch: { action: StopwatchAction, now: Schema.Finite },
  ChangedSetting: { setting: Setting },
  ChangedSound: { on: Schema.Boolean },
  OpenedSettings: { method: PressMethod },
  ClosedSettings: {},
});
type Message = typeof AppMessage.Type;
type H = Html.H<Message>;

// Each press reads the clock as it lands, so a test's TestClock decides the
// time and a start is never a frame late.
export const TimeTimer = Command.make(
  "TimeTimer",
  { args: { action: TimerAction } },
  ({ action }) =>
    Effect.map(Clock.currentTimeMillis, (now) =>
      AppMessage.DidTimer({ action, now })
    )
);

export const TimeStopwatch = Command.make(
  "TimeStopwatch",
  { args: { action: StopwatchAction } },
  ({ action }) =>
    Effect.map(Clock.currentTimeMillis, (now) =>
      AppMessage.DidStopwatch({ action, now })
    )
);

// About 30 frames a second while the page shows, enough for a stopwatch's
// hundredths, and once a second behind another tab, for the page title.
const tick = (visible: boolean) =>
  Subscription.make("tick", visible ? 33 : 1000, (ms) =>
    Stream.fromEffectSchedule(
      Clock.currentTimeMillis,
      Schedule.spaced(Duration.millis(ms))
    ).pipe(Stream.map((now) => AppMessage.Ticked({ now })))
  );

// One sleep until the end, rather than counting ticks, so the end lands on
// time even when a background tab slows the ticks down.
const finishAt = (endsAt: number) =>
  Subscription.make("finish", endsAt, (endsAt) =>
    Stream.fromEffect(
      Effect.gen(function* () {
        const now = yield* Clock.currentTimeMillis;
        yield* Effect.sleep(Duration.millis(Math.max(0, endsAt - now)));
        return AppMessage.Finished({ now: yield* Clock.currentTimeMillis });
      })
    )
  );

const applyTimer = (
  state: Timer,
  setting: Setting,
  action: TimerAction,
  now: number
): Timer => {
  switch (action) {
    case "start":
      return timer.start(durationOf(setting), now);
    case "pause":
      return timer.pause(state, now);
    case "resume":
      return timer.resume(state, now);
    case "restart":
      return timer.restart(state, now);
    case "cancel":
      return timer.ready;
  }
};

const applyStopwatch = (
  state: Stopwatch,
  action: StopwatchAction,
  now: number
): Stopwatch => {
  switch (action) {
    case "start":
      return stopwatch.start(state, now);
    case "pause":
      return stopwatch.pause(state, now);
    case "lap":
      return stopwatch.lap(state, now);
    case "reset":
      return stopwatch.idle;
  }
};

// The alarm rings only for a timer that ends while the app is open. One
// that ended while the page was closed just shows that time is up.
const ringWindow = 5000;

type Model = typeof AppModel.Type;

const AppModel = Schema.Struct({
  route: AppRoute,
  timer: Timer,
  setting: Setting,
  stopwatch: Stopwatch,
  sound: Schema.Boolean,
  now: Schema.Finite,
  visible: Schema.Boolean,
  // How the gear opened the settings dialog, or null while it's shut.
  settings: Schema.NullOr(PressMethod),
});

const saved = (model: Model): Saved => ({
  timer: model.timer,
  setting: model.setting,
  stopwatch: model.stopwatch,
  sound: model.sound,
});

const save = (model: Model) =>
  SaveState.make({ saved: saved(model) }).pipe(Command.asNoop);

const alarm = (action: AlarmAction) =>
  Alarm.make({ action }).pipe(Command.asNoop);

const pageTitle = (route: AppRoute) => {
  switch (route._tag) {
    case "Timer":
      return t("timer");
    case "Stopwatch":
      return t("stopwatch");
    case "NotFound":
      return t("notFound");
  }
};

// A running timer shows its time in the tab's title, wherever the app is,
// and so does a running stopwatch on its own page.
const documentTitle = (model: Model) => {
  const page = pageTitle(model.route);
  const state = model.timer;
  if (state._tag === "Done") {
    return t("titleWith", { status: t("timeUp"), page });
  }
  if (state._tag === "Running") {
    const time = countdownFace(timer.left(state, model.now)).main;
    return t("titleWith", { status: time.replaceAll(" ", ""), page });
  }
  if (
    model.route._tag === "Stopwatch" &&
    stopwatch.status(model.stopwatch) === "running"
  ) {
    const time = stopwatchFace(
      stopwatch.elapsed(model.stopwatch, model.now)
    ).main;
    return t("titleWith", { status: time.replaceAll(" ", ""), page });
  }
  return page;
};

// Time's up while another page shows: a banner that stops the alarm, so it
// can be silenced from anywhere.
const timeUpBanner = (h: H) =>
  h.div
    .attr("role", "alert")
    .class(sx(styles.banner))
    .children(
      h.span.children(t("timeUp")),
      h.a
        .attr("href", AppRoute.Timer.href())
        .class(sx(styles.bannerLink))
        .children(t("showTimer")),
      h.button
        .attr("type", "button")
        .class(sx(styles.bannerButton))
        .on("click", AppMessage.AskedTimer({ action: "cancel" }))
        .children(t("stop"))
    );

const notFound = (h: H) =>
  h.main
    .attr("id", "main")
    .class(sx(styles.notFound))
    .children(
      h.h1.class(sx(styles.notFoundTitle)).children(t("notFound")),
      h.p.children(t("notFoundDetail")),
      h.a
        .attr("href", AppRoute.Timer.href())
        .class(sx(styles.bannerLink))
        .children(t("showTimer"))
    );

const routeView = (h: H, model: Model) =>
  AppRoute.match(model.route, {
    Timer: () =>
      TimerPage(h, {
        key: "timer",
        props: {
          timer: model.timer,
          setting: model.setting,
          now: model.now,
          settingsOpen: model.settings !== null,
        },
        onEmit: {
          OpenedSettings: ({ method }) => AppMessage.OpenedSettings({ method }),
          Asked: ({ action }) => AppMessage.AskedTimer({ action }),
          ChangedSetting: ({ setting }) =>
            AppMessage.ChangedSetting({ setting }),
        },
      }),
    Stopwatch: () =>
      StopwatchPage(h, {
        key: "stopwatch",
        props: {
          stopwatch: model.stopwatch,
          now: model.now,
          settingsOpen: model.settings !== null,
        },
        onEmit: {
          OpenedSettings: ({ method }) => AppMessage.OpenedSettings({ method }),
          Asked: ({ action }) => AppMessage.AskedStopwatch({ action }),
        },
      }),
    NotFound: () => notFound(h),
  });

// Moves time on: the model's clock, and the timer if its end has passed. A
// tick can notice the end before the finish subscription does, after the
// computer slept, so both come through here.
const advance = (model: Model, now: number) => {
  const before = model.timer;
  const after = timer.finish(before, now);
  const ended = before !== after && after._tag === "Done";
  const next: Model = { ...model, now, timer: after };
  const ring =
    ended && model.sound && now - after.endedAt <= ringWindow
      ? [alarm("ring")]
      : [];
  return { next, commands: ended ? [save(next), ...ring] : [] };
};

export const AppNoDeps = Html.component({
  name: "App",
  props: Schema.Struct({
    route: AppRoute,
    saved: Saved,
    now: Schema.Finite,
  }),
  model: AppModel,
  message: AppMessage,
}).make({
  init: ($) => ({
    route: $.props.route,
    ...$.props.saved,
    now: $.props.now,
    visible: true,
    settings: null,
  }),
  update: {
    ChangedRoute: ($, { route }) =>
      $.evolve({ route, settings: null }).viewTransition(["navigate"]),
    ChangedVisibility: ($, { visible }) => $.evolve({ visible }),
    Ticked: ($, { now }) => {
      const { next, commands } = advance($.model, now);
      return $.evolve(next).run(...commands);
    },
    Finished: ($, { now }) => {
      const { next, commands } = advance($.model, now);
      return $.evolve(next).run(...commands);
    },
    AskedTimer: ($, { action }) => {
      const starts =
        action === "start" || action === "resume" || action === "restart";
      const stops = action === "restart" || action === "cancel";
      return $.run(
        TimeTimer.make({ action }),
        ...(starts ? [alarm("prime")] : []),
        ...(stops ? [alarm("silence")] : [])
      );
    },
    DidTimer: ($, { action, now }) => {
      const next: Model = {
        ...$.model,
        now,
        timer: applyTimer($.model.timer, $.model.setting, action, now),
      };
      return $.evolve(next).run(save(next));
    },
    AskedStopwatch: ($, { action }) => $.run(TimeStopwatch.make({ action })),
    DidStopwatch: ($, { action, now }) => {
      const next: Model = {
        ...$.model,
        now,
        stopwatch: applyStopwatch($.model.stopwatch, action, now),
      };
      return $.evolve(next).run(save(next));
    },
    ChangedSetting: ($, { setting }) => {
      const next: Model = { ...$.model, setting };
      return $.evolve(next).run(save(next));
    },
    ChangedSound: ($, { on }) => {
      const next: Model = { ...$.model, sound: on };
      return $.evolve(next).run(save(next), ...(on ? [] : [alarm("silence")]));
    },
    OpenedSettings: ($, { method }) => $.evolve({ settings: method }),
    ClosedSettings: ($) => $.evolve({ settings: null }),
  },
  subscriptions: ({ model }) => [
    Router.subscription(AppRoute, model.route, (route) =>
      AppMessage.ChangedRoute({ route })
    ),
    HtmlSubscription.onVisibility((visible) =>
      AppMessage.ChangedVisibility({ visible })
    ),
    (timer.isTicking(model.timer) ||
      stopwatch.status(model.stopwatch) === "running") &&
      tick(model.visible),
    model.timer._tag === "Running" && finishAt(model.timer.endsAt),
  ],
  head: ({ model }) => [
    Head.title(documentTitle(model)),
    HtmlHead.lang(currentLocale()),
    HtmlHead.dir(currentDirection()),
  ],
  view: (h, model) =>
    h.div.children(
      h.a
        .attr("href", "#main")
        .class(sx(styles.skipLink))
        .children(t("skipToContent")),
      model.timer._tag === "Done" &&
        model.route._tag !== "Timer" &&
        timeUpBanner(h),
      routeView(h, model),
      SettingsDialog(h, {
        key: "settings",
        props: {
          open: model.settings !== null,
          openMethod: model.settings,
          sound: model.sound,
        },
        onEmit: {
          ChangedSound: ({ on }) => AppMessage.ChangedSound({ on }),
          Closed: () => AppMessage.ClosedSettings(),
        },
      })
    ),
});

export const App = AppNoDeps.pipe(
  Component.provide([Alarm.layer, SaveState.layer])
);

export const appProps = Effect.all([
  Router.props(AppRoute),
  loadSaved,
  Clock.currentTimeMillis,
]).pipe(Effect.map(([{ route }, saved, now]) => ({ route, saved, now })));

const styles = stylex.create({
  skipLink: {
    position: "absolute",
    top: space.sm,
    insetInlineStart: space.sm,
    zIndex: 2,
    paddingBlock: space.sm,
    paddingInline: space.md,
    borderRadius: radius.md,
    backgroundColor: color.surfaceEmphasis,
    color: color.textOnEmphasis,
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    transform: { default: "translateY(-200%)", ":focus-visible": "none" },
    outline: {
      default: "none",
      ":focus-visible": `${focus.width} solid ${color.focus}`,
    },
    outlineOffset: 2,
  },
  banner: {
    position: "fixed",
    top: space.sm,
    insetInline: space.sm,
    zIndex: 2,
    display: "flex",
    alignItems: "center",
    gap: space.md,
    maxWidth: 480,
    marginInline: "auto",
    paddingBlock: space.sm,
    paddingInline: space.lg,
    borderRadius: radius.lg,
    backgroundColor: color.surfaceEmphasis,
    color: color.textOnEmphasis,
    fontSize: fontSize.body,
    fontWeight: 700,
    lineHeight: lineHeight.body,
  },
  bannerLink: {
    marginInlineStart: "auto",
    color: "inherit",
    fontWeight: 600,
    borderRadius: radius.sm,
    outline: {
      default: "none",
      ":focus-visible": `${focus.width} solid ${color.focus}`,
    },
    outlineOffset: 2,
  },
  bannerButton: {
    minHeight: 36,
    paddingInline: space.md,
    borderWidth: 0,
    borderRadius: radius.md,
    backgroundColor: color.textOnEmphasis,
    color: color.surfaceEmphasis,
    fontFamily: "inherit",
    fontSize: fontSize.sm,
    fontWeight: 700,
    lineHeight: lineHeight.sm,
    cursor: "pointer",
    outline: {
      default: "none",
      ":focus-visible": `${focus.width} solid ${color.focus}`,
    },
    outlineOffset: 2,
  },
  notFound: {
    display: "grid",
    justifyItems: "start",
    gap: space.md,
    maxWidth: 420,
    marginInline: "auto",
    padding: space.xl,
  },
  notFoundTitle: {
    margin: 0,
    fontSize: fontSize.title,
    fontWeight: 700,
    lineHeight: lineHeight.title,
  },
});
