# @tbrevik/nordic-ui-kit

Zero-dependency, product-agnostic Nordic UI design tokens, ergonomic accessibility base layer, archetype presets, and optional host/embedded iframe bridge for independent React / Tailwind CSS v4 web applications.

## Installation

Pin to a release tag over HTTPS (works with `npm`, `bun`, GitHub Actions, and Cloudflare Workers/Pages without auth tokens). For npm 12+, add `allow-remote=root` to `.npmrc`.

```json
{
  "dependencies": {
    "@tbrevik/nordic-ui-kit": "https://github.com/tbrevik/nordic-ui-kit/archive/refs/tags/v0.2.0.tar.gz"
  }
}
```

## CSS Usage (Tailwind CSS v4)

```css
@import "tailwindcss";
@import "@tbrevik/nordic-ui-kit/tokens.css";
@import "@tbrevik/nordic-ui-kit/presets/fintech.css";
@import "@tbrevik/nordic-ui-kit/base.css";
@import "@tbrevik/nordic-ui-kit/embedded.css";
```

### Available Presets
- `presets/wallboard.css` — Airy dashboard / wallboard with frosted glass and fjord teal accent
- `presets/fintech.css` — Compact personal-finance layout with crisp hairlines and pine emerald accent
- `presets/playful.css` — Warm storybook paper, forest green accent, and oversized accessible touch targets
- `presets/tabletop.css` — Tactile game chrome with crisp ink contrast and gold focus rings
- `presets/sanctuary.css` — Dark-first warm evening surfaces with candlelight amber & sage accents

## Optional Host / Embedded App Bridge (`./host-bridge`)

Allows an independent web app to cooperate with a host popup shell (activity heartbeats for idle-return timers, live theme/mode/language sync, and graceful `before-close` hooks for locking vaults or flushing saves). **Completely inert when the app runs standalone.**

```ts
import { initEmbeddedAppBridge } from '@tbrevik/nordic-ui-kit/host-bridge';

const bridge = initEmbeddedAppBridge({
  onContextChange: ({ theme, lang }) => {
    // Apply live theme or language from host shell
  },
  onBeforeClose: (reason) => {
    // Lock sensitive vault / flush state before popup closes
  },
});
```

See [`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md) for principles and migration guidelines.
