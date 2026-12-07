import type { Component } from "effect/ui";
import type { SwitchParts } from "effect/ui/kit/Switch";

import * as stylex from "@stylexjs/stylex";
import { Schema } from "effect";
import { UiSchema, View } from "effect/ui";
import { Html, HtmlSubscription } from "effect/ui/html";
import { Dialog, Switch } from "effect/ui/kit";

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
  PressMethod,
  settingsDialogId,
  states,
  sx,
  tipGroup,
  withTip,
} from "#shared/ui";

import { t } from "./copy.ts";

// The media queries, written out here because StyleX reads them from this
// file. `lint/__tests__/media-queries.test.ts` keeps every copy the same.
// Room for the ring with the buttons beside it and the tabs along the top.
const wide = "@media (min-width: 900px) and (min-height: 600px)";
const reducedMotion = "@media (prefers-reduced-motion: reduce)";

// The kit sets these on the backdrop and popup for the first frame after the
// dialog opens and while it closes, so both move in from and out to them.
const entering = ":is([data-starting-style], [data-ending-style])";

export const SettingsDialogEvents = UiSchema.TaggedEnum({
  ChangedSound: { on: Schema.Boolean },
  Closed: {},
});

export const SettingsDialogMessage = UiSchema.TaggedEnum({
  ToggledSound: { on: Schema.Boolean },
  RequestedClose: {},
  OpenedTip: {},
  ClosedTip: {},
  HeldKey: {},
});
type Message = typeof SettingsDialogMessage.Type;
type H = Html.H<Message>;
type Parts = Component.Headless.Parts<typeof Dialog>;

const closeButton = (h: H, dialog: Parts, tipOpen: boolean) =>
  withTip(
    h,
    "close-tip",
    {
      text: t("close"),
      open: tipOpen,
      // Below, it would cover the Sound switch.
      side: "left",
      onOpen: () => SettingsDialogMessage.OpenedTip(),
      onClose: () => SettingsDialogMessage.ClosedTip(),
    },
    (trigger) =>
      dialog
        .close(trigger(h.button))
        .attr("aria-label", t("close"))
        .class(sx(styles.close, states.layer))
        .children(icon(h, icons.close))
  );

// Focus starts on the switch, the one thing to change, rather than on Close.
const switchButton = (h: H, dialog: Parts, parts: SwitchParts<Message>) =>
  parts
    .root(
      dialog.initialFocus(
        h.button
          .attr("id", "sound")
          .attr("aria-describedby", "sound-description")
          .class(sx(styles.switch))
      )
    )
    .children(parts.thumb(h.span.class(sx(styles.thumb))));

const soundRow = (h: H, dialog: Parts, sound: boolean) =>
  Switch(h, {
    props: { checked: sound },
    onToggle: ({ checked }) =>
      SettingsDialogMessage.ToggledSound({ on: checked }),
    view: (parts) =>
      h.div
        .class(sx(styles.row))
        .children(
          h.div
            .class(sx(styles.text))
            .children(
              h.label
                .attr("id", "sound-label")
                .attr("for", "sound")
                .class(sx(styles.name))
                .children(t("sound")),
              h.p
                .attr("id", "sound-description")
                .class(sx(styles.description))
                .children(t("soundDescription"))
            ),
          switchButton(h, dialog, parts)
        ),
  });

const header = (h: H, dialog: Parts, tipOpen: boolean) => {
  const title = dialog.title(h.h2.class(sx(styles.title))).children(t("title"));
  return tipGroup(
    h,
    h.div
      .class(sx(styles.header))
      .children(title, closeButton(h, dialog, tipOpen))
  );
};

// An empty text node while the dialog is shut, as a view needs some content.
const popupOf = (h: H, dialog: Parts, tipOpen: boolean, sound: boolean) => {
  const popup = dialog
    .popup(h.div.class(sx(styles.popup)))
    .children(header(h, dialog, tipOpen), soundRow(h, dialog, sound));
  const viewport = dialog
    .viewport(h.div.class(sx(styles.viewport)))
    .children(popup);
  return (
    dialog
      .portal(h.div)
      ?.children(dialog.backdrop(h.div.class(sx(styles.backdrop))), viewport) ??
    View.text("")
  );
};

// A button presses on each repeat of a held Enter. Opened by one, the dialog
// moves focus to the switch, where the repeats would flip it over and over,
// so they're cancelled while it's open. Space presses on keyup, so its
// repeats press nothing.
const heldEnter = HtmlSubscription.onDocument(
  "keydown",
  ({ key, repeat }) =>
    repeat && key === "Enter" ? SettingsDialogMessage.HeldKey() : undefined,
  { preventDefault: true }
);

// A sheet along the bottom of a phone, as iOS draws settings, and a card in
// the middle of a wider screen. The gear in each screen's header opens it.
export const SettingsDialog = Html.component({
  name: "SettingsDialog",
  props: Schema.Struct({
    open: Schema.Boolean,
    openMethod: Schema.NullOr(PressMethod),
    sound: Schema.Boolean,
  }),
  model: Schema.Struct({ tip: Schema.Boolean }),
  message: SettingsDialogMessage,
  events: SettingsDialogEvents,
}).make({
  init: () => ({ tip: false }),
  update: {
    ToggledSound: ($, { on }) =>
      $.emit(SettingsDialogEvents.ChangedSound({ on })),
    RequestedClose: ($) =>
      $.evolve({ tip: false }).emit(SettingsDialogEvents.Closed()),
    OpenedTip: ($) => $.evolve({ tip: true }),
    ClosedTip: ($) => $.evolve({ tip: false }),
    HeldKey: ($) => $.model,
  },
  subscriptions: ($) => [$.props.open && heldEnter],
  view: (h, model) =>
    Dialog(h, {
      props: {
        open: h.props.open,
        id: settingsDialogId,
        openMethod: h.props.openMethod,
      },
      onEmit: {
        RequestedOpen: () => undefined,
        RequestedClose: () => SettingsDialogMessage.RequestedClose(),
        Settled: () => undefined,
      },
      view: (dialog) => popupOf(h, dialog, model.tip, h.props.sound),
    }),
});

const styles = stylex.create({
  backdrop: {
    position: "fixed",
    inset: 0,
    backgroundColor: color.shadowBackdrop,
    opacity: { default: 1, [entering]: 0 },
    transitionProperty: "opacity",
    // No longer than the popup's, as the kit removes both when the popup's
    // transition ends.
    transitionDuration: {
      default: "200ms",
      [wide]: "150ms",
      [reducedMotion]: "0s",
    },
    transitionTimingFunction: "ease-out",
  },
  viewport: {
    position: "fixed",
    inset: 0,
    display: "grid",
    alignItems: { default: "end", [wide]: "center" },
    justifyItems: { default: "stretch", [wide]: "center" },
    padding: { default: 0, [wide]: space.xl },
  },
  popup: {
    boxSizing: "border-box",
    width: { default: "100%", [wide]: 400 },
    maxWidth: "100%",
    maxHeight: "100%",
    overflowY: "auto",
    overscrollBehavior: "contain",
    paddingTop: space.sm,
    paddingInline: space.lg,
    paddingBottom: {
      default: `calc(${space.xl} + env(safe-area-inset-bottom))`,
      [wide]: space.xl,
    },
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderBottomLeftRadius: { default: 0, [wide]: radius.lg },
    borderBottomRightRadius: { default: 0, [wide]: radius.lg },
    // A hairline keeps the card apart from a dark page, where the shadow
    // barely shows. A sheet only needs it along its top.
    borderStyle: "solid",
    borderColor: color.divider,
    borderTopWidth: 1,
    borderInlineWidth: { default: 0, [wide]: 1 },
    borderBottomWidth: { default: 0, [wide]: 1 },
    backgroundColor: color.surface,
    color: color.text,
    boxShadow: {
      default: "none",
      [wide]: `0 12px 32px -8px ${color.shadowDialog}`,
    },
    outline: "none",
    // Up from the bottom edge on a phone, and a fade on a wider screen.
    transform: {
      default: "none",
      [entering]: "translateY(100%)",
      [wide]: { default: "none", [entering]: "scale(0.98)" },
    },
    opacity: { default: 1, [wide]: { default: 1, [entering]: 0 } },
    transitionProperty: "transform, opacity",
    transitionDuration: {
      default: "300ms",
      [wide]: "150ms",
      [reducedMotion]: "0s",
    },
    transitionTimingFunction: {
      default: "cubic-bezier(0.32, 0.72, 0, 1)",
      [wide]: "ease-out",
    },
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: space.md,
  },
  title: {
    margin: 0,
    fontSize: fontSize.label,
    fontWeight: 700,
    lineHeight: lineHeight.label,
  },
  close: {
    display: "grid",
    placeItems: "center",
    flexShrink: 0,
    width: 44,
    height: 44,
    marginInlineEnd: `calc(-1 * ${space.md})`,
    padding: 0,
    borderWidth: 0,
    borderRadius: radius.lg,
    backgroundColor: "transparent",
    color: color.text,
    cursor: "pointer",
    outline: {
      default: "none",
      ":focus-visible": `${focus.width} solid ${color.focus}`,
    },
    outlineOffset: -2,
  },
  row: {
    display: "flex",
    alignItems: "center",
    gap: space.lg,
    paddingTop: space.md,
  },
  text: {
    display: "grid",
    gap: space.xxs,
    flexGrow: 1,
  },
  name: {
    fontSize: fontSize.body,
    fontWeight: 700,
    lineHeight: lineHeight.body,
    color: color.text,
  },
  description: {
    margin: 0,
    fontSize: fontSize.sm,
    lineHeight: lineHeight.sm,
    color: color.textMuted,
  },
  switch: {
    position: "relative",
    flexShrink: 0,
    boxSizing: "border-box",
    width: 51,
    height: 31,
    padding: 0,
    borderWidth: 0,
    borderRadius: radius.full,
    backgroundColor: {
      default: color.control,
      ":is([data-checked])": color.controlOn,
    },
    cursor: "pointer",
    transitionProperty: "background-color",
    transitionDuration: { default: "150ms", [reducedMotion]: "0s" },
    outline: {
      default: "none",
      ":focus-visible": `${focus.width} solid ${color.focus}`,
    },
    outlineOffset: 2,
  },
  thumb: {
    position: "absolute",
    top: 2,
    insetInlineStart: 2,
    width: 27,
    height: 27,
    borderRadius: "50%",
    backgroundColor: color.onFill,
    boxShadow: `0 1px 3px ${color.shadowTooltip}`,
    transform: {
      default: "none",
      ":is([data-checked])": "translateX(20px)",
    },
    transitionProperty: "transform",
    transitionDuration: { default: "150ms", [reducedMotion]: "0s" },
  },
});
