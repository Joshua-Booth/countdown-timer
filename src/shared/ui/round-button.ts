import type { IconShape } from "./icons.ts";
import type { Html } from "effect/ui/html";

import * as stylex from "@stylexjs/stylex";

import {
  color,
  focus,
  fontSize,
  lineHeight,
  radius,
  space,
} from "#shared/tokens.stylex";

import { icon } from "./icon.ts";
import { sx } from "./sx.ts";

// The media queries, written out here because StyleX reads them from this
// file. `lint/__tests__/media-queries.test.ts` keeps every copy the same.
const wide = "@media (min-width: 900px) and (min-height: 600px)";
// A mouse or trackpad, where a keyboard is likely too, so key hints help.
const pointer = "@media (hover: hover) and (pointer: fine)";
const reducedMotion = "@media (prefers-reduced-motion: reduce)";

// Blue starts, pink goes back to the start, grey stops: the design's three
// round buttons. Each fill keeps its drawn colour, and the label under it
// takes a darker shade of the same hue so it can be read.
type RoundTone = "start" | "restart" | "pause";

interface RoundButton<M> {
  readonly tone: RoundTone;
  readonly icon: IconShape;
  readonly label: string;
  readonly onClick: M;
  /** The key that does the same, as aria-keyshortcuts names it. */
  readonly keys?: string;
  /** The key as the hint under the label shows it. */
  readonly hint?: string;
  readonly disabled?: boolean;
  /** Nudges an icon whose shape sits off its own centre, like a play arrow. */
  readonly nudge?: boolean;
}

export const roundButton = <M>(h: Html.H<M>, button: RoundButton<M>) =>
  h.button
    .attr("type", "button")
    .attr("aria-keyshortcuts", button.keys)
    .attr("disabled", button.disabled === true ? "" : undefined)
    .class(sx(stylex.defaultMarker(), styles.button))
    .on("click", button.onClick)
    .children(
      h.span
        .class(sx(styles.circle, fills[button.tone]))
        .children(icon(h, button.icon, button.nudge === true && styles.nudge)),
      // Keyed by its text, so Pause becoming Stop is a new label in place,
      // not the old one moving to stay centred.
      h.span
        .key(button.label)
        .class(sx(styles.label, labels[button.tone]))
        .children(button.label),
      button.hint !== undefined &&
        h.kbd
          .attr("aria-hidden", "true")
          .class(sx(styles.hint))
          .children(button.hint)
    );

const styles = stylex.create({
  button: {
    display: "inline-flex",
    flexDirection: "column",
    alignItems: "center",
    padding: 0,
    borderWidth: 0,
    borderRadius: radius.lg,
    backgroundColor: "transparent",
    color: "inherit",
    fontFamily: "inherit",
    cursor: { default: "pointer", ":disabled": "default" },
    opacity: { default: 1, ":disabled": 0.45 },
    touchAction: "manipulation",
    outline: {
      default: "none",
      ":focus-visible": `${focus.width} solid ${color.focus}`,
    },
    outlineOffset: 4,
  },
  circle: {
    display: "grid",
    placeItems: "center",
    boxSizing: "border-box",
    width: 63,
    height: 63,
    borderRadius: "50%",
    // The drawn 0.33 edge. Chrome draws any border at least a pixel wide,
    // so this is a shadow, which keeps its fraction of a pixel.
    boxShadow: `inset 0 0 0 0.33px ${color.edge}`,
    color: color.onFill,
    filter: {
      default: "none",
      [stylex.when.ancestor(":hover")]: "brightness(0.95)",
      [stylex.when.ancestor(":active")]: "brightness(0.9)",
    },
    transform: {
      default: "none",
      [stylex.when.ancestor(":active")]: "scale(0.94)",
    },
    transitionProperty: "transform, filter",
    transitionDuration: { default: "80ms", [reducedMotion]: "0s" },
    transitionTimingFunction: "ease-out",
  },
  nudge: {
    transform: "translateX(2px)",
  },
  label: {
    marginTop: space.label,
    fontSize: fontSize.label,
    fontWeight: 600,
    lineHeight: lineHeight.label,
    letterSpacing: "0.03em",
  },
  hint: {
    display: {
      default: "none",
      [wide]: { default: "none", [pointer]: "block" },
    },
    marginTop: space.xxs,
    color: color.textMuted,
    fontFamily: "inherit",
    fontSize: fontSize.xs,
    lineHeight: lineHeight.xs,
  },
});

const fills = stylex.create({
  start: { backgroundColor: color.accent },
  restart: { backgroundColor: color.restart },
  pause: { backgroundColor: color.pause },
});

const labels = stylex.create({
  start: { color: color.labelStart },
  restart: { color: color.labelRestart },
  pause: { color: color.labelPause },
});
