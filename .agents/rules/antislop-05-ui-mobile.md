---
trigger: model_decision
description: "Anti Slop UI visual and mobile layout rules: color, layout, decorative elements, app/dashboard patterns, motion, performance, and mobile responsiveness. Load when building or editing any interface or responsive layout."
---

# Anti Slop — UI Visual & Mobile Layout Rules

> Part of the antislop system. Load together with the core rules. This covers UI visual depth (color, layout, components, decoration, motion, performance) and mobile layout (breakpoints, scale, grids, overflow, tap targets, navigation).

---

## Visual & Color

### Generic Blue-Purple Gradient
- **Tell:** blue-to-purple, blue-to-cyan, or purple-to-pink gradients used as the primary color treatment, or a full-page colored glow
- **Why:** the most over-represented color treatment in training data. Marks the design as AI-generated at a glance
- **Fix:** pull the palette from `DESIGN.md` or the product's own identity. Keep a gradient only as a hierarchy function with the reason written down (R-01)
- **Same default family:** harsh or rainbow gradients, purple-and-black schemes, neon or pastel palettes, blurred radial orbs behind the hero

### Excessive Glassmorphism
- **Tell:** blur/backdrop-filter on the navbar, cards, modals, and sidebar at the same time
- **Why:** flattens hierarchy; when every surface is glass, nothing is foreground
- **Fix:** treat glass as an accent. Dose cap: at most 1-2 elements (R-10)

### Excessive Border Radius
- **Tell:** every element is pill-shaped: buttons, inputs, cards, badges, modals
- **Fix:** set a small set of radii in the design system and apply deliberately (R-11)

### Overly Soft Shadows
- **Tell:** every component carries a large shadow; the whole page feels like it is floating
- **Fix:** use shadow as an elevation marker only, write the elevation reason down (R-12)

### Glow Everywhere
- **Tell:** glow on cards, buttons, icons, badges, backgrounds, and borders simultaneously
- **Fix:** reserve glow for a maximum of 1-2 important elements as a focus accent (R-13)

### Background Grid
- **Tell:** grid squares, blueprint lines, graph paper, dot grids, or thin repeating lines behind content
- **Fix:** use texture or pattern only when it genuinely supports the product's identity, with the reason written down (R-07)

### Dark Mode Default for No Reason
- **Tell:** the whole page is dark simply because it looks "tech", with no branding consideration
- **Fix:** choose the theme from brand identity, product type, and audience (R-21). If there is no strong reason for a fixed theme, build a working light/dark toggle.

### Too Many Colors in the Palette
- **Tell:** 5-7 different colors on one page with no clear design system
- **Fix:** cap the active palette at 2-3 core colors + 1 accent (R-29)

### Excessive Accent Color
- **Tell:** one accent color on buttons, icons, badges, links, lines, backgrounds, and glows at once
- **Fix:** the accent belongs at the key moment only

### Sterile Default
- **Tell:** flat white or near-white, thin grey borders, small radius, no texture, generic font, no identity
- **Fix:** this is a direction problem. Add `DESIGN.md` or resolve the Design Read, then raise the liveliness dials

---

## Layout & Components

### Monotonous Template Layout
- **Tell:** hero, subtitle, 2 CTAs, screenshot, feature grid, testimonials, FAQ, CTA, footer, in that order, every time
- **Fix:** build the structure around actual content needs (R-05, C-3). Section order follows the product's story.

### Copy-Paste Feature Cards
- **Tell:** identical size, height, icon, layout, and padding across all feature cards
- **Fix:** create variation that reflects content hierarchy, with the reason written down (R-14)

### Bento Grid
- **Tell:** a section made of a mosaic of differently-sized cards filling the space like a tiled dashboard
- **Fix:** use a bento grid only when the content genuinely has elements of different sizes to show (R-05)

### Uniform Spacing
- **Tell:** padding, margin, and gaps are identical across every section
- **Fix:** use whitespace as structure and vary it with the RHYTHM dial. Establish a spacing scale, then use different levels to separate and connect (R-05)

### "How It Works" Always 3 Steps
- **Tell:** round icon + number 1, 2, 3 + short text, always three steps, always the same shape
- **Fix:** present the process as it actually is (R-05)

### "Trusted By" Logo Bar
- **Tell:** a row of generic company logos directly below the hero
- **Fix:** only show real, verifiable logos (R-18, R-36, C-5). If the product has no such customers, do not fabricate a logo bar.

### "Most Popular" Pricing Card
- **Tell:** middle pricing tier always highlighted with a capsule badge; always three tiers
- **Fix:** highlight the tier that actually serves the product's goals, write why (R-31). Use as many tiers as the product really has (R-05).

### Demo Without a Product
- **Tell:** the page sells a product that is never shown working: no real demo, no ToS, no Privacy Policy
- **Fix:** show the real product working, or say honestly it is not shipped yet (R-38, C-5)

### 4-Column Template Footer
- **Tell:** Product / Company / Resources / Legal columns with no variation
- **Fix:** structure the footer around what the product actually links to (R-05)

### Uniform Section Rhythm
- **Tell:** every section is centered title + subtitle + identical card grid, with no variation
- **Fix:** vary composition with the RHYTHM dial (R-05)

---

## Decorative Elements

### Generic AI Icons
- **Tell:** sparkle, star, magic, lightning, diamond, cube, robot, or AI orb as feature icons
- **Fix:** use icons genuinely relevant to the content, with the relevance written down when the glyph is generic (R-04)

### Lucide Icons
- **Tell:** every icon comes from the same thin-stroke, rounded-corner library (Lucide or a visual clone)
- **Fix:** pick icons for relevance first; then decide whether the library's weight and stroke suit the product's character (R-04)

### Emoji as Decoration
- **Tell:** literal emoji scattered through copy, headings, badges, and buttons: 🚀 in a headline, ✅ beside every bullet
- **Fix:** remove emoji from UI text. Use a real, relevant icon with the reason written down (R-04), or no mark at all.

### Small Arrows on Every Button
- **Tell:** `→` or `↗` placed on almost every button as pure decoration
- **Fix:** arrows are not the default identity for buttons (R-08). Keep them for the action that genuinely benefits from a direction cue.

### Colored Left Stripe
- **Tell:** a thin colored vertical bar on the left edge of cards, list rows, or section headers, used as decoration
- **Fix:** the stripe must carry information or go (R-01, R-31). A left edge that marks real state (active, warning, new) is a signal.

### AI Capsule Badges
- **Tell:** pill shape, thin border, glow, small dot, uppercase, containing "AI Powered", "Beta", "New"
- **Fix:** badges only when functionally needed, with the need written down, and never the full combination (R-09)

### Eyebrow Badge Above the Headline
- **Tell:** a small pill sitting directly above the H1, holding a category label that the headline beneath it already says
- **Fix:** cut it and let the headline do the work. If the label carries information the headline does not, fold it into the subheadline (R-09)

### Decorative Status Dot
- **Tell:** a small colored dot beside a heading or nav item that marks nothing, usually glowing and pulsing on a loop
- **Fix:** a dot must mark a real state (active, live, recording, warning). If it marks nothing, remove it (R-19, R-31)

### Generic AI Typography
- **Tell:** large monospace headings, or uppercase labels with extreme letter-spacing ("HOW IT WORKS", "FEATURES")
- **Fix:** choose typeface from brand character, not the model's default pick, and write the reason (R-06)

### Fake Terminal Window
- **Tell:** a styled terminal window with traffic-light dots, a prompt line, and typed-out commands, used as the hero or feature visual
- **Fix:** if the product is genuinely a terminal, use a real, working screenshot. Otherwise show the actual product UI (R-06, C-5)

### Illustrations With No Connection
- **Tell:** Undraw, Storyset, or generic 3D blob characters with no real connection to the product
- **Fix:** illustrations must have a direct connection to the product, with the connection written down (R-22)

---

## Structural & Flow

### Dead Navigation
- **Tell:** navbar links to pages or sections that do not exist
- **Fix:** every navigation item must have a real destination (R-24)

### Non-Functional Controls
- **Tell:** buttons do nothing, dropdowns won't open, forms cannot submit
- **Fix:** every interactive element has real behavior, or it is removed (R-26)

### Sections That Fill a Template
- **Tell:** a section exists because "every AI landing page has one", not because the content needs it
- **Fix:** every section earns its place from the product's content (C-3)

---

## App & Dashboard

### Default Dashboard Shell
- **Tell:** left sidebar, top bar, four stat cards, a chart, a table — before anyone asked what the screen is for
- **Fix:** name the screen's job and the one decision the user makes on it, then build the hierarchy around that (C-3, R-20)

### Stat Cards With Invented Numbers
- **Tell:** a row of four cards reading 12,483 / 94.2% / $48.2K / 1,204, each with a green "+12% this week" delta
- **Fix:** show real numbers or none (R-17, R-38). A delta appears only when the comparison period is real and named.

### Filler Activity Feed
- **Tell:** "Sarah Chen updated a document, 2 hours ago", repeated with rotating names and avatars
- **Fix:** the feed shows real events or does not ship (R-18, R-38). An honest empty state beats a fabricated feed.

### Charts Without a Question
- **Tell:** a line or donut chart placed because the space looked bare, with a generic title ("Overview", "Performance")
- **Fix:** write the question the chart answers before drawing it, and put that question in the title ("Failed jobs per hour, last 24h"). If a sentence answers it better, write the sentence (C-3).

### Generic Table Columns
- **Tell:** Name, Status, Date, Actions, whatever the rows actually are, with a three-dot menu on every row
- **Fix:** pick columns from the decision the user makes in this table, and put the deciding field early (R-26)

### Filler Data in Fields and Columns
- **Tell:** empty form fields and table columns filled with fake but plausible data: `John Doe`, `johndoe@example.com`
- **Fix:** leave empty cells empty, or use placeholders that clearly say what goes there: `Your Name`, `email@example.com`, `[REAL DATA]` (R-23, R-38)

### Placeholder Empty and Loading States
- **Tell:** "No data available" with an illustration, a bare spinner, or a full-page skeleton
- **Fix:** an empty state says why it is empty and gives the one action that fills it. A loading state says what it is loading. An error state says what failed and what to do next (R-27).

---

## Motion

### Endless Pulses and Loops
- **Tell:** elements that pulse, bounce, or float forever with no user trigger
- **Fix:** motion must have a clear UX purpose, written down (R-19). Animation guides attention to a moment; it does not run on a loop.

### Template Animations Stacked
- **Tell:** every element uses Fade Up + Fade In + Floating + Scale + Bounce simultaneously
- **Fix:** choreograph motion to a purpose and to the MOTION dial (R-19). Not everything moves.

---

## Performance

### Unsized Media That Shifts the Layout
- **Tell:** `<img>`, `<video>`, `<iframe>`, ads, or embeds with no `width`/`height` or `aspect-ratio`
- **Fix:** give every media element intrinsic dimensions or `aspect-ratio`, reserve space for anything that loads late (R-40)

### Hero Image Loaded Like Any Other Image
- **Tell:** the largest above-the-fold image is `loading="lazy"`, set as a CSS background, or injected by JavaScript
- **Fix:** an `<img>` in the HTML with `fetchpriority="high"`, never lazy (R-40)

### Render-Blocking Third-Party Script
- **Tell:** synchronous analytics, chat, or tag-manager scripts in `<head>`
- **Fix:** `defer`/`async`, or load on interaction (R-40)

---

## Mobile Layout

> The principle: **mobile layout is a different layout, not the desktop layout at a smaller size.**

### Breakpoints

**Desktop-Only Layout:** define a real mobile state at the breakpoint where content stops working. If the mobile view is just the desktop view at a smaller width, the layout is not done (R-03).

**Breakpoint Driven by Device List:** place breakpoints where the content actually breaks, not at fixed device widths. Test by narrowing the viewport and watching where it snaps (R-03).

**Mobile Styled Last:** an override patch is not a mobile design. Give the narrow viewport its own deliberate sizes and stacking (R-03, R-35).

**Two-State Layout:** define real states across the width range (mobile, tablet, desktop). A typical reflow is three states. Verify by dragging the viewport through the whole range (R-03, R-35).

### Scale & Sizing

**Desktop-Sized Everything:** give mobile its own size step: smaller type scale, tighter section padding, smaller gaps (R-03, R-05).

**Fixed Pixel Type:** use fluid type (`clamp()`) so sizes scale with the viewport, or set a smaller type step at the breakpoint (R-03, R-06).

**100vh Sections:** use `auto` or `dvh` where a real full-height section is intended. `100vh` overflows the visible area on mobile browsers (R-03).

**Huge Empty Padding:** reduce section padding at the breakpoint to a mobile register (roughly half or less) (R-03, R-05).

### Grids & Stacking

**Columns That Don't Collapse:** collapse the grid to a single reflowing column at the breakpoint. Side-by-side becomes stacked (R-03).

**Fixed-Width Grid:** size tracks with `minmax()` or `auto-fit` and `auto-fill` so columns shrink and wrap with content (R-03).

**Forced 12-Column:** let columns follow the content. On mobile the content usually wants one column, or two at most (R-03).

### Overflow

**Horizontal Scroll Leak:** find the element wider than the viewport (table, code block, image, long unbroken string), then contain or reflow it. Verify zero horizontal scroll at the narrowest target (R-03, R-35).

**Overflow Hidden Clipping:** let the content reflow instead of clipping. Clip only where cropping is the design intent (R-03).

**Fixed-Width Children:** size children with relative units and let them wrap (`flex-wrap`, fluid widths, `min-width: 0` on grid children) (R-03).

### Tap Targets

**Under-Sized Targets:** give interactive targets a minimum touch area of 44 x 44 px, using padding or a larger hit box (R-03).

**Targets Too Close:** leave a clear gap between adjacent interactive targets so a finger press does not hit both (R-03).

**Hover-Only Interactions:** give every hover-only interaction a tap equivalent; interactive elements must show visible `:active` feedback (R-03).

### Mobile Navigation

**Nav That Stays Desktop:** collapse the nav into a mobile pattern at the breakpoint: a bottom nav for primary destinations, or a menu for the rest (R-03).

**The Bare Hamburger:** label the hamburger ("Menu"), or keep the primary destinations visible and hide only secondary ones (R-03).

**Bottom Nav That Eats Content:** reserve the bar's height for the content: scroll padding and safe-area insets so nothing important is ever hidden behind it (R-03).

**Sticky Nav Steals the Screen:** keep fixed nav compact; collapse or shrink it on scroll where appropriate (R-03).

---

## UI Skill Checklist

Run these alongside the core Delivery Gate when the task is UI work. All answers must be **yes**:

- [ ] Is the palette derived from `DESIGN.md` or a written brand identity, not the default gradient set? (R-01, R-29)
- [ ] Is the accent used at the key moment only, not spread across every element?
- [ ] Is the copy free of decorative emoji scattered through headings, bullets, and buttons? (R-04)
- [ ] Do section compositions vary according to the declared RHYTHM dial instead of repeating one template? (R-05)
- [ ] Is the layout free of the default AI shapes: bento-grid mosaic, fake terminal window, three pricing columns, and left-edge color stripes with no meaning? (R-05, R-01)
- [ ] Is the space above the H1 clear of a pill badge holding a label the headline already says? (R-09)
- [ ] Does every navigation item and interactive element have a real destination or behavior? (R-24, R-26)
- [ ] Does motion follow the declared MOTION dial and serve a written purpose, with no endless loops? (R-19)
- [ ] Is glass, glow, shadow, and radius used at their dose caps, not as a page-wide default? (R-10, R-11, R-12, R-13)
- [ ] Is every colored dot and status light marking a real state, with no decorative glow or endless pulse? (R-13, R-19, R-31)
- [ ] On an app screen, is the layout built around the decision the user makes there? (C-3, R-20)
- [ ] Is every number, delta, feed entry, and table row real or a labelled placeholder? (R-17, R-18, R-38)
- [ ] Do empty form fields and table cells carry honest placeholders instead of fake-looking data? (R-23, R-38)
- [ ] Do the empty, loading, and error states name the cause and the next action? (R-27)
- [ ] Does the page hold up at every breakpoint, theme, and state, and pass keyboard-only use? (R-03, R-34, C-4)
- [ ] Is every media element sized, the hero image in the HTML with `fetchpriority="high"` and not lazy, no third-party script blocking render? (R-40, R-36)

## Layoutmobile Skill Checklist

Run these when the task is mobile or responsive layout work. All answers must be **yes**:

- [ ] Does the layout reflow into a distinct mobile state rather than a squeezed desktop? (R-03)
- [ ] Are there defined states across the width range, not just phone and desktop? (R-03, R-35)
- [ ] Do sizes (type, padding, gaps, section heights) use a mobile scale, not desktop sizes unchanged? (R-03, R-05)
- [ ] Do multi-column grids collapse and stack instead of colliding? (R-03)
- [ ] Is there no horizontal overflow and nothing clipped? (R-03)
- [ ] Are interactive targets at least 44 x 44 px with spacing between them? (R-03)
- [ ] Do hover-only interactions have a tap equivalent with visible feedback? (R-03)
- [ ] Does the navigation reflow into a mobile pattern (bottom nav or menu) instead of a squeezed desktop row? (R-03)
- [ ] Do fixed nav bars never cover content and respect safe areas? (R-03)
- [ ] Is the layout verified at mobile breakpoints? (R-35)

