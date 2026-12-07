import { Schema } from "effect";
import { Route } from "effect/ui";

export const Tab = Schema.Literals(["timer", "stopwatch"]);
export type Tab = typeof Tab.Type;

export const AppRoute = Route.union({
  Timer: Route.make("/"),
  Stopwatch: Route.make("/stopwatch"),
  // `from` is the tab the gear was pressed on, which Back returns to.
  Settings: Route.make("/settings", { search: { from: Schema.optional(Tab) } }),
  NotFound: Route.make("/*"),
});
export type AppRoute = typeof AppRoute.Type;

export const tabHref = (tab: Tab) =>
  tab === "timer" ? AppRoute.Timer.href() : AppRoute.Stopwatch.href();
