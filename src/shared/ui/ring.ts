import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import * as stylex from "@stylexjs/stylex";

import { color } from "#shared/tokens.stylex";

import { sx } from "./sx.ts";

// The media queries, written out here because StyleX reads them from this
// file. `lint/__tests__/media-queries.test.ts` keeps every copy the same.
const wide = "@media (min-width: 900px) and (min-height: 600px)";

// The ring as drawn: 288.67 across, a 6.67 stroke inside its edge. Its arc
// starts flat at 12 o'clock and runs clockwise to a round end.
const size = 288.67;
const centre = size / 2;
const radius = 141;
const stroke = 6.67;
const circumference = 2 * Math.PI * radius;

type RingTone = "accent" | "restart";

interface Ring {
  /** How much of the ring to draw, from 0 to 1. */
  readonly fraction: number;
  readonly tone: RingTone;
}

const clamp = (fraction: number) => Math.min(1, Math.max(0, fraction));

const arc = <M>(h: Html.H<M>, fraction: number) => {
  const angle = 2 * Math.PI * fraction;
  const end = {
    cx: (centre + radius * Math.sin(angle)).toFixed(2),
    cy: (centre - radius * Math.cos(angle)).toFixed(2),
  };
  return [
    h.circle.attrs({
      cx: String(centre),
      cy: String(centre),
      r: String(radius),
      fill: "none",
      stroke: "currentColor",
      "stroke-width": String(stroke),
      "stroke-dasharray": `${(circumference * fraction).toFixed(2)} ${circumference.toFixed(2)}`,
      transform: `rotate(-90 ${centre} ${centre})`,
    }),
    // A round cap would round both ends. Only the moving end is round, and
    // at nothing it's a dot at 12 o'clock, where the arc will grow from.
    fraction < 1 &&
      h.circle.attrs({ ...end, r: String(stroke / 2), fill: "currentColor" }),
  ];
};

export const ring = <M>(
  h: Html.H<M>,
  { fraction, tone }: Ring,
  ...content: ReadonlyArray<View.Content<M>>
) => {
  const shown = clamp(fraction);
  return h.div.class(sx(styles.root)).children(
    h.svg
      .attrs({ viewBox: `0 0 ${size} ${size}`, "aria-hidden": "true" })
      .class(sx(styles.svg, tones[tone]))
      .children(...arc(h, shown)),
    h.div.class(sx(styles.content)).children(...content)
  );
};

const styles = stylex.create({
  root: {
    position: "relative",
    display: "grid",
    width: { default: size, [wide]: 376 },
    height: { default: size, [wide]: 376 },
  },
  svg: {
    gridRow: "1",
    gridColumn: "1",
    width: "100%",
    height: "100%",
    overflow: "visible",
  },
  content: {
    gridRow: "1",
    gridColumn: "1",
    position: "relative",
  },
});

const tones = stylex.create({
  accent: { color: color.accent },
  restart: { color: color.restart },
});
