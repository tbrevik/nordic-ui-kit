# @tbrevik/nordic-ui-kit

Zero-dependency, product-agnostic Nordic UI design tokens, ergonomic accessibility base layer, and archetype presets for independent React / Tailwind CSS v4 web applications.

## Installation

Pin to a release tag over HTTPS (works with `npm`, `bun`, GitHub Actions, and Cloudflare Workers/Pages without auth tokens):

```json
{
  "dependencies": {
    "@tbrevik/nordic-ui-kit": "https://github.com/tbrevik/nordic-ui-kit/archive/refs/tags/v0.1.0.tar.gz"
  }
}
```

## Usage (Tailwind CSS v4)

```css
@import "tailwindcss";
@import "@tbrevik/nordic-ui-kit/tokens.css";
@import "@tbrevik/nordic-ui-kit/presets/fintech.css";
@import "@tbrevik/nordic-ui-kit/base.css";
```

### Available Presets
- `presets/wallboard.css` — Airy dashboard / wallboard with frosted glass and fjord teal accent
- `presets/fintech.css` — Compact personal-finance layout with crisp hairlines and pine emerald accent
- `presets/playful.css` — Warm storybook paper, forest green accent, and oversized accessible touch targets
- `presets/tabletop.css` — Tactile game chrome with crisp ink contrast and gold focus rings
- `presets/sanctuary.css` — Dark-first warm evening surfaces with candlelight amber & sage accents

See [`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md) for principles and migration guidelines.
