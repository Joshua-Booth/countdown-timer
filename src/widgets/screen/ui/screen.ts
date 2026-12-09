import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import * as stylex from "@stylexjs/stylex";
import { DialogTrigger } from "effect/ui/kit";

import { type Tab, tabHref } from "#shared/routes";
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
  page,
  type PressMethod,
  settingsDialogId,
  states,
  sx,
  type Tip,
  tipGroup,
  withTip,
} from "#shared/ui";

import { t } from "./copy.ts";

// The media queries, written out here because StyleX reads them from this
// file. `lint/__tests__/media-queries.test.ts` keeps every copy the same.
// Room for the ring with the buttons beside it and the tabs along the top.
const wide = "@media (min-width: 900px) and (min-height: 600px)";
// Room besides for a panel, such as laps, beside the ring.
const wider = "@media (min-width: 1024px) and (min-height: 600px)";

export type TipKey = "back" | "settings";

export interface ScreenTips<M> {
  readonly open: TipKey | null;
  readonly onOpen: (key: TipKey) => M;
  readonly onClose: () => M;
}

// A way back from the screen, such as Change the time. A phone draws it as
// the design's chevron in the header. A wide screen has room to say what it
// does, so there it's a labelled button under the ring.
export interface Back<M> {
  readonly label: string;
  // Whether a key pressed it, so the screen can move focus on from it.
  readonly onPress: (byKey: boolean) => M;
}

// The gear, which opens the settings dialog the app draws.
export interface Settings<M> {
  readonly open: boolean;
  readonly onOpen: (method: PressMethod) => M;
}

export interface Screen<M> {
  readonly title: string;
  readonly tab: Tab;
  readonly back: Back<M> | null;
  readonly settings: Settings<M>;
  readonly tips: ScreenTips<M>;
  readonly body: Stage<M>;
}

// A tab's screen: the ring, the round buttons under it (or beside it, on a
// wide screen), and a panel such as laps.
export interface Stage<M> {
  readonly ring: View.Content<M>;
  readonly buttons:
    | { readonly one: View.Content<M> }
    | { readonly left: View.Content<M>; readonly right: View.Content<M> };
  readonly panel?: Panel<M>;
}

// Under the buttons, or beside the ring on a wider screen. There the room
// for it stays while it's empty, so the ring doesn't move as it fills, and
// elsewhere an empty one is left out.
export interface Panel<M> {
  readonly content: View.Content<M>;
  readonly empty: boolean;
}

const tip = <M>(tips: ScreenTips<M>, key: TipKey, text: string): Tip<M> => ({
  text,
  open: tips.open === key,
  onOpen: () => tips.onOpen(key),
  onClose: () => tips.onClose(),
});

// A key presses a header button once. Space presses it when it's let go,
// with or without a modifier, and a held Enter doesn't press it again. Until
// then, each Space keydown, and each repeat of Enter, only shuts the button's
// tip. Both keys send a message, so they're cancelled: the page's Space
// shortcut skips them, and the browser doesn't press the button as well.
const keyDown =
  <M>(tips: ScreenTips<M>) =>
  ({ key, repeat }: Html.KeyPayload) =>
    key === " " || (key === "Enter" && repeat) ? tips.onClose() : undefined;
const spaceUp =
  <M>(message: M) =>
  ({ key }: Html.KeyPayload) =>
    key === " " ? message : undefined;

// A click from the keyboard, or from a screen reader, has no pointer type.
const fromKey = (pointerType: string) =>
  pointerType !== "mouse" && pointerType !== "touch" && pointerType !== "pen";

// Both of Back's buttons press it the same way, from a pointer or a key.
const backPress = <M>(back: Back<M>, tips: ScreenTips<M>) => ({
  click: ({ pointerType }: Html.PointerPayload) =>
    back.onPress(fromKey(pointerType)),
  keydown: keyDown(tips),
  keyup: spaceUp(back.onPress(true)),
});

const backButton = <M>(h: Html.H<M>, back: Back<M>, tips: ScreenTips<M>) => {
  const press = backPress(back, tips);
  return withTip(h, "back-tip", tip(tips, "back", back.label), (trigger) =>
    trigger(h.button)
      .attr("type", "button")
      .attr("aria-label", back.label)
      .class(sx(styles.barButton, states.layer, styles.backButton))
      .on("click", press.click)
      .on("keydown", press.keydown, { preventDefault: true })
      .on("keyup", press.keyup, { preventDefault: true })
      .children(icon(h, icons.back))
  );
};

// Back on a wide screen, where only one of the two buttons shows at a time.
const backBelow = <M>(h: Html.H<M>, back: Back<M>, tips: ScreenTips<M>) => {
  const press = backPress(back, tips);
  return h.button
    .attr("type", "button")
    .class(sx(styles.backBelow, states.layer))
    .on("click", press.click)
    .on("keydown", press.keydown, { preventDefault: true })
    .on("keyup", press.keyup, { preventDefault: true })
    .children(back.label);
};

// DialogTrigger gives the gear the dialog's ARIA, points the dialog back at
// it to return focus, and says whether a click came from a pointer or a key.
const settingsButton = <M>(
  h: Html.H<M>,
  settings: Settings<M>,
  tips: ScreenTips<M>
) =>
  withTip(h, "settings-tip", tip(tips, "settings", t("settings")), (trigger) =>
    DialogTrigger(h, {
      element: trigger(h.button),
      props: { open: settings.open, popupId: settingsDialogId },
      onPress: ({ method }) => settings.onOpen(method),
    })
      .attr("type", "button")
      .attr("aria-label", t("settings"))
      .class(sx(styles.barButton, states.layer, styles.settingsButton))
      .on("keydown", keyDown(tips), { preventDefault: true })
      .on("keyup", spaceUp(settings.onOpen("keyboard")), {
        preventDefault: true,
      })
      .children(icon(h, icons.settings))
  );

const tabLink = <M>(h: Html.H<M>, tab: Tab, current: Tab) =>
  h.a
    .attr("href", tabHref(tab))
    .attr("aria-current", tab === current ? "page" : undefined)
    .class(sx(styles.tab, states.layer, tab === current && styles.currentTab))
    .children(
      h.span
        .class(sx(styles.tabIcon))
        .children(
          icon(
            h,
            tab === "timer" ? icons.timer : icons.stopwatch,
            styles.tabSvg,
            tab === current && styles.currentIcon
          )
        ),
      h.span
        .class(sx(styles.tabLabel))
        .children(tab === "timer" ? t("timer") : t("stopwatch"))
    );

const tabBar = <M>(h: Html.H<M>, current: Tab) =>
  h.nav
    .attr("aria-label", t("tabs"))
    .class(sx(styles.tabBar))
    .children(
      h.div
        .class(sx(styles.tabs))
        .children(
          tabLink(h, "stopwatch", current),
          tabLink(h, "timer", current)
        )
    );

const buttonsOf = <M>(h: Html.H<M>, buttons: Stage<M>["buttons"]) =>
  "one" in buttons
    ? [h.div.class(sx(styles.one)).children(buttons.one)]
    : [
        h.div.class(sx(styles.left)).children(buttons.left),
        h.div.class(sx(styles.right)).children(buttons.right),
      ];

const panelOf = <M>(h: Html.H<M>, panel: Panel<M>) =>
  h.div
    .class(sx(styles.panel, panel.empty && styles.panelEmpty))
    .children(panel.content);

const stageMain = <M>(h: Html.H<M>, s: Screen<M>) =>
  h.main
    .attr("id", "main")
    .class(sx(styles.main, s.body.panel !== undefined && styles.mainWithPanel))
    .children(
      h.h1.class(sx(styles.title, styles.titleHidden)).children(s.title),
      h.div.class(sx(styles.ring)).children(s.body.ring),
      ...buttonsOf(h, s.body.buttons),
      s.back !== null && backBelow(h, s.back, s.tips),
      s.body.panel !== undefined && panelOf(h, s.body.panel)
    );

const header = <M>(h: Html.H<M>, s: Screen<M>) =>
  tipGroup(
    h,
    h.header
      .class(sx(styles.bar))
      .children(
        s.back !== null && backButton(h, s.back, s.tips),
        settingsButton(h, s.settings, s.tips)
      )
  );

export const screen = <M>(h: Html.H<M>, s: Screen<M>) =>
  h.div
    .class(sx(page.root, styles.screen))
    .children(tabBar(h, s.tab), header(h, s), stageMain(h, s));

// Phone sizes are the 2020 design's, measured from the top of the screen
// under the status bar. The wide layout is new: tabs along the top, and the
// buttons either side of a larger ring, in the middle of the window.
const tabBarHeight = 102.5;
const column = 184;
// The width of a round button's circle.
const circle = 63;
// On a wide screen: the bar's height, the ring's size, and the room under
// the ring for Start or Change the time, its gap included.
const barWide = 72;
const ringWide = 376;
const belowWide = 152;
// The panel beside the ring on a wider screen.
const panelWider = 256;

// The button columns are as wide as a button's circle, whatever its label.
// A longer label, like Resume, hangs over both sides evenly, so nothing
// moves when a label changes.
const columnsPhone = `${column}px ${column}px`;
const columnsWide = `minmax(0, 1fr) ${circle}px ${ringWide}px ${circle}px minmax(0, 1fr)`;
const areasPhone = `". ." "title title" ". ." "ring ring" ". ." "left right" "panel panel"`;
// A wide screen's second row is the room under the ring, for Start or
// Change the time.
const areasWide = `". left ring right ." ". . . . ." ". panel panel panel ."`;

const styles = stylex.create({
  screen: {
    boxSizing: "border-box",
    minHeight: "100dvh",
    display: { default: "block", [wide]: "grid" },
    gridTemplateRows: { default: null, [wide]: `${barWide}px 1fr` },
    gridTemplateColumns: { default: null, [wide]: "1fr" },
    paddingBottom: {
      default: `calc(${tabBarHeight}px + env(safe-area-inset-bottom))`,
      [wide]: 0,
    },
  },
  bar: {
    position: "relative",
    height: { default: 60, [wide]: barWide },
    gridRow: { default: null, [wide]: "1" },
    gridColumn: { default: null, [wide]: "1" },
  },
  barButton: {
    position: "absolute",
    top: { default: 8, [wide]: 14 },
    display: "grid",
    placeItems: "center",
    width: 44,
    height: 44,
    borderRadius: radius.lg,
    color: color.text,
    backgroundColor: "transparent",
    borderWidth: 0,
    padding: 0,
    cursor: "pointer",
    outline: {
      default: "none",
      ":focus-visible": `${focus.width} solid ${color.focus}`,
    },
    outlineOffset: -2,
  },
  backButton: {
    display: { default: "grid", [wide]: "none" },
    insetInlineStart: 17,
  },
  // Sits where Start does, the same way down, so the ring stays put.
  backBelow: {
    display: { default: "none", [wide]: "inline-flex" },
    gridColumn: { default: null, [wide]: "ring" },
    gridRow: { default: null, [wide]: "2" },
    justifySelf: "center",
    alignSelf: "start",
    alignItems: "center",
    height: 40,
    marginTop: space.xxl,
    paddingBlock: 0,
    paddingInline: space.lg,
    borderWidth: 0,
    borderRadius: radius.lg,
    backgroundColor: color.surfaceSubtle,
    color: color.text,
    fontFamily: "inherit",
    fontSize: fontSize.sm,
    fontWeight: 700,
    lineHeight: lineHeight.sm,
    letterSpacing: "0.02em",
    whiteSpace: "nowrap",
    cursor: "pointer",
    outline: {
      default: "none",
      ":focus-visible": `${focus.width} solid ${color.focus}`,
    },
    outlineOffset: 2,
  },
  settingsButton: {
    insetInlineEnd: { default: 21, [wide]: 24 },
  },
  main: {
    display: "grid",
    justifyContent: "center",
    gridTemplateColumns: { default: columnsPhone, [wide]: columnsWide },
    gridTemplateRows: {
      default: "12.8px 40px 29.87px 288.67px 63.17px auto auto",
      [wide]: `${ringWide}px auto auto`,
    },
    gridTemplateAreas: { default: areasPhone, [wide]: areasWide },
    columnGap: { default: 0, [wide]: space.stage },
    alignContent: "start",
    gridRow: { default: null, [wide]: "2" },
    // The ring and the room under it sit in the middle of the window, a set
    // height whatever shows, so the ring doesn't move as the buttons change.
    paddingTop: {
      default: 0,
      [wide]: `max(${space.xl}, calc((100dvh - ${barWide + ringWide + belowWide}px) / 2))`,
    },
    paddingInline: { default: 0, [wide]: space.xl },
    paddingBottom: space.xl,
    outline: "none",
  },
  // On a wider screen the panel joins the row, and the ring and its buttons
  // move over so the whole row sits in the middle.
  mainWithPanel: {
    gridTemplateColumns: {
      default: columnsPhone,
      [wide]: columnsWide,
      [wider]: `${circle}px ${ringWide}px ${circle}px ${panelWider}px`,
    },
    gridTemplateAreas: {
      default: areasPhone,
      [wide]: areasWide,
      [wider]: `"left ring right panel" ". . . ." ". . . ."`,
    },
  },
  title: {
    gridArea: "title",
    margin: 0,
    fontSize: fontSize.title,
    fontWeight: 700,
    lineHeight: lineHeight.title,
    letterSpacing: "0.02em",
    textAlign: "center",
  },
  // A wide screen's tabs name the screen just above, so its heading is left
  // for screen readers.
  titleHidden: {
    position: { default: null, [wide]: "absolute" },
    width: { default: null, [wide]: 1 },
    height: { default: null, [wide]: 1 },
    overflow: { default: null, [wide]: "hidden" },
    clipPath: { default: null, [wide]: "inset(50%)" },
    whiteSpace: { default: null, [wide]: "nowrap" },
  },
  ring: {
    gridArea: "ring",
    justifySelf: "center",
  },
  left: {
    gridArea: "left",
    justifySelf: "unsafe center",
    alignSelf: { default: "start", [wide]: "center" },
  },
  right: {
    gridArea: "right",
    justifySelf: "unsafe center",
    alignSelf: { default: "start", [wide]: "center" },
  },
  one: {
    gridColumn: { default: "1 / -1", [wide]: "ring" },
    gridRow: { default: "6", [wide]: "2" },
    justifySelf: "center",
    paddingTop: { default: 0, [wide]: space.xxl },
  },
  // Beside the ring it's no taller than the ring, and its content can
  // scroll inside it.
  panel: {
    gridArea: "panel",
    display: { default: null, [wider]: "flex" },
    flexDirection: { default: null, [wider]: "column" },
    alignSelf: { default: null, [wider]: "start" },
    maxHeight: { default: null, [wider]: ringWide },
    paddingTop: { default: space.xl, [wider]: 0 },
  },
  panelEmpty: {
    display: { default: "none", [wider]: "flex" },
  },
  tabBar: {
    position: { default: "fixed", [wide]: "static" },
    insetInline: 0,
    bottom: 0,
    zIndex: 1,
    height: {
      default: `calc(${tabBarHeight}px + env(safe-area-inset-bottom))`,
      [wide]: "auto",
    },
    gridRow: { default: null, [wide]: "1" },
    gridColumn: { default: null, [wide]: "1" },
    justifySelf: { default: null, [wide]: "center" },
    alignSelf: { default: null, [wide]: "center" },
    backgroundColor: { default: color.surface, [wide]: "transparent" },
    // The drawn 0.33 hairline, with the soft shadow above it. A border would
    // be drawn a whole pixel wide, so the line is a gradient.
    backgroundImage: {
      default: `linear-gradient(${color.divider}, ${color.divider})`,
      [wide]: "none",
    },
    backgroundSize: "100% 0.33px",
    backgroundRepeat: "no-repeat",
    boxShadow: {
      default: `0 -1px 2px ${color.shadowDivider}`,
      [wide]: "none",
    },
  },
  tabs: {
    display: "grid",
    justifyContent: "center",
    gridTemplateColumns: {
      default: `${column}px ${column}px`,
      [wide]: "auto auto",
    },
    columnGap: { default: 0, [wide]: space.xs },
    padding: { default: 0, [wide]: space.xs },
    borderRadius: { default: 0, [wide]: radius.lg },
    backgroundColor: {
      default: "transparent",
      [wide]: color.surfaceSubtle,
    },
  },
  tab: {
    display: "flex",
    flexDirection: { default: "column", [wide]: "row" },
    alignItems: "center",
    justifySelf: "center",
    gap: { default: 0, [wide]: space.sm },
    minWidth: { default: 88, [wide]: 0 },
    height: { default: 76, [wide]: 40 },
    paddingInline: { default: 0, [wide]: space.lg },
    borderRadius: radius.md,
    color: color.text,
    textDecoration: "none",
    outline: {
      default: "none",
      ":focus-visible": `${focus.width} solid ${color.focus}`,
    },
    outlineOffset: { default: -2, [wide]: 0 },
  },
  currentTab: {
    color: color.labelStart,
    backgroundColor: { default: "transparent", [wide]: color.surface },
  },
  tabIcon: {
    display: "grid",
    placeItems: "center",
    height: { default: 42, [wide]: 24 },
    marginTop: { default: space.lg, [wide]: 0 },
  },
  tabSvg: {
    color: color.text,
    width: { default: null, [wide]: 20 },
    height: { default: null, [wide]: 20 },
  },
  currentIcon: {
    color: color.accent,
  },
  tabLabel: {
    marginTop: { default: space.xs, [wide]: 0 },
    fontSize: { default: fontSize.tab, [wide]: fontSize.sm },
    fontWeight: 700,
    lineHeight: { default: lineHeight.tab, [wide]: lineHeight.sm },
    letterSpacing: "0.02em",
  },
});
