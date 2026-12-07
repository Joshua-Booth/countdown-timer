import { Schema } from "effect";
import { Route } from "effect/ui";

export const Tab = Schema.Literals(["timer", "stopwatch"]);
export type Tab = typeof Tab.Type;

export const AppRoute = Route.union(
  {
    Timer: Route.make("/"),
    Stopwatch: Route.make("/stopwatch"),
    NotFound: Route.make("/*"),
  },
  // Settings was a page before it became a dialog. Old links land on the
  // timer, whose gear opens it.
  Route.redirect("/settings", () => ({ _tag: "Timer", params: {}, search: {} }))
);
export type AppRoute = typeof AppRoute.Type;

export const tabHref = (tab: Tab) =>
  tab === "timer" ? AppRoute.Timer.href() : AppRoute.Stopwatch.href();
