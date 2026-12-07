import { Effect, Layer } from "effect";
import { AtomRegistry } from "effect/reactivity";
import { BrowserHost, BrowserRouter } from "effect/ui/html";

import { App, appProps, browserStorage } from "#app/root";

import { AppRoute } from "#shared/routes";

// In development StyleX serves its CSS from memory and refreshes it as files
// change. A build writes it into the global stylesheet instead.
if (import.meta.env.DEV) {
  void import("virtual:stylex:runtime");
}

const Main = Layer.suspend(() =>
  BrowserHost.mount(App, appProps, document.getElementById("app")!)
).pipe(
  Layer.provide([
    BrowserRouter.layer({ routes: AppRoute }),
    AtomRegistry.layer,
    browserStorage,
  ])
);

// index.html preloads Lato. Waiting for it, for a second at most, lets the
// first paint use it, so no text moves when it arrives. A slower font swaps
// in later. A test keeps these weights in step with fonts.css.
const latoWeights = ["400", "600", "700"];

const latoLoaded = Effect.tryPromise(() =>
  Promise.all(
    latoWeights.map((weight) => document.fonts.load(`${weight} 1em Lato`))
  )
).pipe(Effect.timeoutOption("1 second"), Effect.ignore);

latoLoaded.pipe(Effect.andThen(Layer.launch(Main)), Effect.runFork);
