import { DialogInteraction } from "effect/ui/kit";

// The settings dialog's id. The gear in each screen's header points at it, so
// the dialog gives focus back to the gear when it closes.
export const settingsDialogId = "settings-dialog";

// How a button was pressed. The kit's dialog reads it to decide where focus
// goes when it opens and closes.
export const PressMethod = DialogInteraction;
export type PressMethod = typeof PressMethod.Type;

// A click from the keyboard has no pointer type.
export const pressMethod = (pointerType: string): PressMethod =>
  pointerType === "mouse" || pointerType === "touch" || pointerType === "pen"
    ? pointerType
    : "keyboard";
