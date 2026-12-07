import { Effect, Schema } from "effect";
import { Command } from "effect/ui";

export const AlarmAction = Schema.Literals(["prime", "ring", "silence"]);
export type AlarmAction = typeof AlarmAction.Type;

// Two soft bell tones, a fifth apart, every 1.5 seconds for 15 seconds.
const notes = [880, 1318.5] as const;
const every = 1.5;
const rings = 10;

interface Chime {
  readonly stop: () => void;
}

const chime = (context: AudioContext): Chime => {
  const master = context.createGain();
  master.gain.value = 0.25;
  master.connect(context.destination);
  const start = context.currentTime + 0.05;
  for (let i = 0; i < rings; i++) {
    notes.forEach((frequency, n) => {
      const at = start + i * every + n * 0.18;
      const tone = context.createOscillator();
      const gain = context.createGain();
      tone.type = "sine";
      tone.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(1, at + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 1.1);
      tone.connect(gain).connect(master);
      tone.start(at);
      tone.stop(at + 1.2);
    });
  }
  return { stop: () => master.disconnect() };
};

// A browser only plays sound after a tap or key press, so Start primes the
// audio, and the end of the timer can then ring even from a background tab.
// Where there's no Web Audio, such as the test host, it does nothing.
export class Alarm extends Command.Service<Alarm>()("app/Alarm", {
  args: { action: AlarmAction },
}) {
  static readonly layer = this.toLayer(
    Effect.sync(() => {
      let context: AudioContext | undefined;
      let ringing: Chime | undefined;
      const audio = () => {
        if (context === undefined && typeof AudioContext !== "undefined") {
          context = new AudioContext();
        }
        return context;
      };
      const silence = () => {
        ringing?.stop();
        ringing = undefined;
      };
      const run = (action: AlarmAction) => {
        const ctx = audio();
        if (ctx === undefined) return;
        if (action === "prime") {
          void ctx.resume().catch(() => undefined);
          return;
        }
        silence();
        if (action === "ring") {
          ringing = chime(ctx);
          navigator.vibrate?.([400, 200, 400, 200, 400]);
        }
      };
      return ({ action }: { readonly action: AlarmAction }) =>
        Effect.sync(() => run(action));
    })
  );
}
