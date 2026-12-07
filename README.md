# Timer

A countdown timer and stopwatch, built from a design I posted on Instagram in 2020. The app follows the design, with a set-time screen, a stopwatch, a settings dialog and a desktop layout added for the states the design didn't cover. Try it at [jb-countdown-timer.netlify.app](https://jb-countdown-timer.netlify.app).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshot-dark.png" />
  <img alt="The timer on a phone, counting down with 06 : 29 left inside a blue ring, Restart on the left and Pause on the right" src="docs/screenshot-light.png" width="375" />
</picture>

## What it does

- Sets a time in minutes and seconds, then counts it down round the ring. Pause, resume and restart it, and it chimes when time's up.
- Times laps on the stopwatch and marks the fastest and slowest.
- Keeps both running through a reload, and shows a banner when the timer ends while you're on another screen.
- Takes Space to start or pause, R to restart and L for a lap.

## Stack

- Effect UI, the UI library in Effect 4.2, for the views
- StyleX with W3C design tokens, and i18next for the text
- Feature-Sliced Design for the layout
- Storybook, Vitest, Playwright and Stryker for the tests

## Run it

You need Git and [mise], which installs the right Node and pnpm versions.

```sh
git clone https://github.com/Joshua-Booth/countdown-timer.git
cd countdown-timer
mise install
pnpm install
pnpm dev
```

The app runs at `http://localhost:5173`.

## Check it

```sh
pnpm check
pnpm check:all
```

`check` covers formatting, types, lint, spelling, unused code and the unit tests. `check:all` also runs every story and the end-to-end tests in Chromium, so run `pnpm exec playwright install chromium` once first.

Note: Effect UI is unstable, so its API may change.

## Licence

[0BSD](./LICENSE). The font and icons have their own licences, listed in [THIRD-PARTY-NOTICES.md](./THIRD-PARTY-NOTICES.md).

[mise]: https://mise.jdx.dev/
