import * as stylex from "@stylexjs/stylex";

// The kit's positioner is a popover element. This takes off the UA styles a
// popover comes with, so only the popup inside it draws.
export const popover = stylex.create({
  positioner: {
    margin: 0,
    padding: 0,
    borderWidth: 0,
    backgroundColor: "transparent",
    overflow: "visible",
    color: "inherit",
  },
});
