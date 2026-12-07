import type { IconShape } from "./icons.ts";
import type { Html } from "effect/ui/html";

import * as stylex from "@stylexjs/stylex";

import { sx } from "./sx.ts";

// Draws one of the design's icons at the size it was drawn, in currentColor.
// The icon is decoration: the control it sits in carries the name.
export const icon = <M>(
  h: Html.H<M>,
  shape: IconShape,
  ...styles: ReadonlyArray<stylex.StyleXStyles | false>
) =>
  h.svg
    .class(sx(base.icon, ...styles))
    .attrs({
      viewBox: `0 0 ${shape.width} ${shape.height}`,
      width: String(shape.width),
      height: String(shape.height),
      "aria-hidden": "true",
    })
    .children(
      ...shape.parts.map((part) =>
        part.stroke === undefined
          ? h.path.attrs({ d: part.d, fill: "currentColor" })
          : h.path.attrs({
              d: part.d,
              fill: "none",
              stroke: "currentColor",
              "stroke-width": String(part.stroke),
              "stroke-linecap": "round",
              "stroke-linejoin": "round",
            })
      )
    );

const base = stylex.create({
  icon: {
    flexShrink: 0,
    overflow: "visible",
  },
});
