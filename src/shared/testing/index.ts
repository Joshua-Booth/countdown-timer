import { Layer } from "effect";
import { AtomRegistry } from "effect/reactivity";
import { Router } from "effect/ui";

import { AppRoute } from "#shared/routes";

// What a page needs to render at a URL outside the browser.
export const atUrl = (url: string) =>
  Layer.mergeAll(Router.memory({ routes: AppRoute, url }), AtomRegistry.layer);

// 09:41 on 7 December 2026, the time the design's status bar shows.
export const designNow = Date.UTC(2026, 11, 7, 9, 41);
