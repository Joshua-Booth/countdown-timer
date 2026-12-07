# Timer

A countdown timer and stopwatch built from Joshua's 2020 Instagram design, with Effect UI (`effect/ui` in effect 4.2), StyleX, i18next and Feature-Sliced Design. There's no server: state lives in localStorage.

Run scripts through mise: `mise exec -- pnpm <script>`. Run `pnpm format`, then `pnpm check`, before saying a change is done, and `pnpm check:all` when a view changed.

The design is the reference for how screens look. Labels are darker shades of the design's colours so they pass AA, and `tokens/` holds every colour, size and space. `src/shared/ui/icons.ts` holds the design's icon paths.

@AGENTS.md
