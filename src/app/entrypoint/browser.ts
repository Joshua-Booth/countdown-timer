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

Layer.launch(Main).pipe(Effect.runFork);
