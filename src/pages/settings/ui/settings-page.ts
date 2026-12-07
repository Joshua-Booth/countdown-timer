import type { SwitchParts } from "effect/ui/kit/Switch";

import * as stylex from "@stylexjs/stylex";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Switch } from "effect/ui/kit";

import { screen, type TipKey } from "#widgets/screen";

import { Tab, tabHref } from "#shared/routes";
import {
  color,
  focus,
  fontSize,
  lineHeight,
  radius,
  space,
} from "#shared/tokens.stylex";
import { sx } from "#shared/ui";

import { t } from "./copy.ts";

// The media queries, written out here because StyleX reads them from this
// file. `lint/__tests__/media-queries.test.ts` keeps every copy the same.
const reducedMotion = "@media (prefers-reduced-motion: reduce)";

export const SettingsPageEvents = UiSchema.TaggedEnum({
  ChangedSound: { on: Schema.Boolean },
});

export const SettingsPageMessage = UiSchema.TaggedEnum({
  ToggledSound: { on: Schema.Boolean },
  OpenedTip: { key: Schema.Literals(["back", "settings"]) },
  ClosedTip: {},
});
type Message = typeof SettingsPageMessage.Type;

const switchButton = (h: Html.H<Message>, parts: SwitchParts<Message>) =>
  parts
    .root(
      h.button
        .attr("id", "sound")
        .attr("aria-describedby", "sound-description")
        .class(sx(styles.switch))
    )
    .children(parts.thumb(h.span.class(sx(styles.thumb))));

const soundRow = (h: Html.H<Message>, sound: boolean) =>
  Switch(h, {
    props: { checked: sound },
    onToggle: ({ checked }) =>
      SettingsPageMessage.ToggledSound({ on: checked }),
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
          switchButton(h, parts)
        ),
  });

export const SettingsPage = Html.component({
  name: "SettingsPage",
  props: Schema.Struct({ sound: Schema.Boolean, from: Tab }),
  model: Schema.Struct({
    tip: Schema.NullOr(Schema.Literals(["back", "settings"])),
  }),
  message: SettingsPageMessage,
  events: SettingsPageEvents,
}).make({
  init: () => ({ tip: null }),
  update: {
    ToggledSound: ($, { on }) =>
      $.emit(SettingsPageEvents.ChangedSound({ on })),
    OpenedTip: ($, { key }) => $.evolve({ tip: key }),
    ClosedTip: ($) => $.evolve({ tip: null }),
  },
  view: (h, model) =>
    screen(h, {
      title: t("title"),
      tab: null,
      back: {
        label:
          h.props.from === "timer" ? t("backToTimer") : t("backToStopwatch"),
        href: tabHref(h.props.from),
      },
      tips: {
        open: model.tip,
        onOpen: (key: TipKey) => SettingsPageMessage.OpenedTip({ key }),
        onClose: () => SettingsPageMessage.ClosedTip(),
      },
      body: { content: soundRow(h, h.props.sound) },
    }),
});

const styles = stylex.create({
  row: {
    display: "flex",
    alignItems: "center",
    gap: space.lg,
    paddingBlock: space.lg,
    borderBlockWidth: 0.33,
    borderBlockStyle: "solid",
    borderBlockColor: color.divider,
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
