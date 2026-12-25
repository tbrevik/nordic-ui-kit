# Nordic UI Design System Principles

`@tbrevik/nordic-ui-kit` keeps independent web applications visually cohesive while letting each product stay completely standalone and tailored to its own audience.

## 1. Two-Layer Architecture

### Layer A — Shared DNA (`tokens.css` + `base.css`)
Every app shares the same structural grammar:
- **Semantic token contract:** `--nui-canvas`, `--nui-surface`, `--nui-surface-muted`, `--nui-border`, `--nui-ink`, `--nui-ink-muted`, `--nui-accent`, `--nui-focus-ring`, plus semantic status colors (`--nui-success`, `--nui-warning`, `--nui-danger`, `--nui-info`).
- **Warm Nordic light / deep slate dark polarity:** Calm, low-glare surfaces with WCAG AA contrast (`>= 4.5:1` for body text).
- **Typography & numbers:** `Plus Jakarta Sans` as default UI sans (unless an accessibility or script requirement specifies another font such as `Lexend`, `Atkinson Hyperlegible`, or `Noto Sans Devanagari`), paired with `JetBrains Mono` + `tabular-nums` for clocks, currency, and numeric readouts.
- **Ergonomics & accessibility:** `touch-action: manipulation`, `prefers-reduced-motion`, minimum `44px` adult touch targets (`58px+` for child-focused interfaces), and high-contrast `:focus-visible` outlines.
- **Iconography:** Consistent stroke icons (`lucide-react`, `strokeWidth` 1.75 default / 2.1 active).

### Layer B — Product Archetype Presets (`presets/*.css`)
Instead of forcing one rigid look, each app imports an archetype preset that adapts four intentional axes:
1. **Accent color** (muted Nordic nature tones: fjord teal, pine emerald, forest green, warm amber/sage).
2. **Surface warmth & elevation** (frosted glass, flat 1px hairlines, tactile borders, or evening-first dark surfaces).
3. **Density & touch ergonomics** (compact data tables vs. 2m wallboard vs. spacious kids buttons).
4. **Radii** (`0.75rem`–`1.5rem`).

## 2. Gradual Adoption (Zero-Shock Migration)

When adopting this kit in an existing live app:
1. Import `@tbrevik/nordic-ui-kit/tokens.css` and your chosen preset (`@tbrevik/nordic-ui-kit/presets/<archetype>.css`).
2. Alias existing app CSS custom properties to `--nui-*` first (0% layout disruption).
3. Keep existing dark/light fallbacks while gradually migrating components to semantic Tailwind v4 `@theme` classes (`bg-canvas`, `bg-surface`, `text-ink`).
4. Never strip away domain-essential UX (e.g., dyslexia fonts, kids touch ergonomics, game board art, or dark-first evening comfort).
