# TrueTeams Design System Direction

The interactive component preview lives at `/design-system`. The dashboard at `/` uses these primitives and the semantic navigation, success, warning and info tokens.

## Personality

Premium, minimal, professional enterprise SaaS focused on productivity. Use clean typography, consistent Lucide iconography, efficient generous spacing, subtle borders, minimal shadows, and purposeful motion. Trello, Linear, and ClickUp are references for qualities, not interfaces to copy.

## Palette direction

Light: `#051F20`, `#0B2B26`, `#163832`, `#235347`, `#8EB69B`, `#DAF1DE`, `#FFFFFF`, `#F7F8F6`.

Dark: `#111111`, `#333330`, `#888582`, `#D5D7C9`, `#F2F2F0`, `#051F20`, `#0B2B26`.

The global stylesheet maps palette values to semantic Tailwind utilities. Verify contrast for text and interactive states; do not treat palette alone as an accessible theme.

## Type, icons, and interaction

Use Geist Sans; Inter is an alternative. Use Lucide React with consistent stroke weights, never emoji application icons. Support keyboard interaction, visible focus, reduced motion, accessible contrast, and responsive desktop/tablet/mobile web layouts.

## Avoid

Purple/blue-dominated generic SaaS styling, excessive gradients, glass effects, oversized components, heavy shadows, decorative promotional sections, and inconsistent icon styles.

## Component conventions

- Define theme values only in `apps/web/app/globals.css` under `:root` and `.dark`. Expose new semantic roles in Tailwind’s inline theme. Use Tailwind utilities throughout components. Avoid inline colors, arbitrary color utilities, custom selectors and component stylesheets.
- Pair `bg-background` with `text-foreground`, `bg-card` with `text-card-foreground` and action surfaces with their matching foreground. Use `border-input` for controls, `ring-ring` for focus and `text-destructive` for errors. Named palette utilities are for swatches.
- Use Geist Sans for headings and body text. Use Geist Mono for code and numeric specimens. Default to text-sm for controls and text-base for mobile inputs. Use the Tailwind spacing scale with gaps of 2–3 for controls and 5–6 for sections. Use rounded-md for controls and rounded-xl for panels.
- Import primitives from `@/components/ui`. Keep sample data and interactions in `@/components/design-system`. Compose Base UI triggers using render to avoid nested buttons. Use the native Select for forms and DropdownMenu for commands or settings.
- Give each input a label and connect errors with aria-describedby. Provide names for icon buttons, hide decorative icons from assistive technology and keep animations motion-safe. Toasts supplement persistent form errors.
- ThemeSwitcher supports light, dark and system settings through next-themes. The existing D shortcut remains available outside editing fields.

## Light surfaces

Use the light canvas for the workspace, white cards and navigation, and mint for the active navigation item. The dark theme retains the deep green sidebar. Board columns use a subtle border tint.
