---
trigger: always_on
description: "Anti Slop Purpose-Gate, Quality Locks, and Liveliness Toolkit: R-01, R-04-R-16, R-19-R-22, R-29-R-31, plus three dials and the Delivery Gate."
---

# Anti Slop — Part 2b & 3: Purpose-Gate, Quality Locks & Liveliness Toolkit

---

## Part 2 Group 2: Purpose-Gate (Technique Allowed, Purpose Required)

Each technique below is allowed. It **FAILS** only when it appears as a default without a stated purpose, or when the reason for it is not written down.

### R-01 — Color & Gradients

- **FORBIDDEN as default without purpose**: blue-to-purple, blue-to-cyan, purple-to-pink gradients as primary colors, harsh or rainbow gradients, purple-and-black schemes, neon or pastel palettes, radial orbs, colored glow backgrounds, neon blue buttons
- **ALLOWED** when the color/gradient is part of an established brand identity OR serves a stated hierarchy goal, with the reason written down
- A gradient that separates one level of hierarchy from another is craft; the same gradient covering the whole page is slop

### R-04 — Icons

- **FORBIDDEN as default without purpose**: Sparkle, Star, Magic, Lightning, Diamond, Orb, Robot as feature icons
- **FORBIDDEN as default without purpose**: an icon set chosen for its recognizable library look (Lucide-style thin rounded strokes) instead of relevance to the content
- Icons must be **genuinely relevant** to the content they represent, and the relevance written down when the icon is a generic glyph
- If no appropriate icon exists, it is better to use none

### R-06 — Typography

- **FORBIDDEN as default without purpose**: large monospace fonts used purely for "terminal" aesthetics, uppercase labels with extreme letter-spacing (`HOW IT WORKS`, `FEATURES`)
- Choose typeface based on brand character, not because it is the AI model's default pick (Inter, Geist, Space Grotesk for sans; Geist Mono, JetBrains Mono, Fira Code for mono), and write the reason
- Typography must **improve readability** and reflect the product's character

### R-07 — Background

- **FORBIDDEN as default without purpose**: grid squares, blueprint lines, graph paper, dot patterns as a background
- Use texture or pattern only if it genuinely supports the product's specific visual identity, with the reason written down

### R-08 — Button Arrows

- Arrows (`→`, `↗`) are not the default identity for every button
- If used, ensure the size is proportional and serves a clear visual purpose, and write that purpose down
- Not every CTA needs an arrow

### R-09 — Badges

- **FORBIDDEN as default without purpose**: capsule badges containing "AI Powered", "Beta", "New", "Secure", "Fast" without context
- Badges may only be used if **functionally needed** (a real status or real label), with the need written down
- Avoid combining: capsule + thin border + glow + small dot + uppercase all at once
- **Eyebrow pill above H1**: cut it and let the headline do the work unless the label carries information the headline does not

### R-10 — Glassmorphism

- Glassmorphism is an **accent** only, not the character of the entire UI
- **Dose cap**: blur/backdrop-filter on at most 1-2 elements; **FORBIDDEN** on navbar, cards, modals, and sidebar simultaneously

### R-12 — Shadow

- Shadow must support **visual hierarchy**, not make every element float
- Use shadow selectively as an elevation marker, not as a default for every component, and write the elevation reason down

### R-13 — Glow

- Glow may only be used as a **focus accent** on a maximum of 1-2 important elements
- **Dose cap**: **FORBIDDEN** on card + button + badge + icon + background + border simultaneously

### R-14 — Feature Cards

- **FORBIDDEN as default without purpose**: all cards having identical size, icon, padding, and layout
- Create visual variation that reflects content hierarchy, and write the hierarchy reason down
- Not every feature needs to be presented as a card

### R-19 — Animations

- Animations must have a **clear UX purpose**, and the purpose written down
- **FORBIDDEN as default without purpose**: every element using Fade Up + Floating + Scale + Bounce simultaneously
- Motion must match the declared MOTION dial (see Part 3)
- Use animation to guide attention, not just to fill the page

### R-22 — Illustrations

- **FORBIDDEN as default without purpose**: Undraw, Storyset, or generic 3D blob character illustrations
- Illustrations must have a direct connection to the product or content, with the connection written down
- If no appropriate and original illustration exists, use real screenshots or no illustration at all

---

## Part 2 Group 3: Quality Locks (Consistency)

### R-05 — Layout & Page Structure

- **FORBIDDEN**: AI template layouts (Hero + 3 cards, Hero + 6 features, Hero + fake stats, etc.)
- **FORBIDDEN**: "How It Works" always in 3 steps with round icons and numbers
- **FORBIDDEN**: bento-grid mosaic as the default section layout
- **FORBIDDEN**: a fake terminal window as the hero or feature visual
- **FORBIDDEN**: pricing always shown as three columns
- **FORBIDDEN**: generic "Trusted By" logo bar directly below the hero
- **FORBIDDEN**: 4-column template footer with Product / Company / Resources / Legal and no variation
- **FORBIDDEN**: every section using the same internal layout pattern (centered title + subtitle + identical card grid)
- Every page must have a structure built around **actual content needs**
- Section order must follow the product's narrative flow, not the AI default order

### R-11 — Border Radius

- Use border radius that is **consistent with the defined design system**
- **FORBIDDEN**: making every element pill-shaped (pill buttons, pill cards, pill inputs, pill badges)
- Radius variation is a visual hierarchy tool; use it deliberately

### R-15 — CTA (Call to Action)

- **FORBIDDEN**: "Get Started", "Learn More", "Try Now", "Explore", "Discover" as default CTAs
- CTAs must be **specific to the product context and the intended action**
- Better examples: "Start Your Free Trial", "Watch Live Demo", "Create Free Account"

### R-16 — Copywriting & Buzzwords

- **FORBIDDEN**: "AI Powered", "Next Generation", "Revolutionary", "Seamless", "Cutting Edge", "Intelligent", "Ultimate", "Powerful", "Effortless"
- Use **specific language** that explains real benefits
- Show evidence, not claims

### R-20 — Visual Identity

- The design must have a strong identity: a specific palette, a typeface chosen for a reason, a unique composition
- Every section must have a clear hierarchy
- Layout is built around the actual product content needs

### R-21 — Dark Mode

- Choose a theme based on brand identity, product type, and target users
- Developer tools, terminals, and creative tools have strong, legitimate reasons for a dark default
- If the product has no strong reason for a fixed theme, **build a working light/dark toggle**
- **FORBIDDEN**: using this rule as an excuse to skip or defer requested work
- A theme toggle you ship must work correctly in BOTH modes

### R-29 — Color Palette

- **REQUIRED**: limit the active palette to a maximum of 2-3 core colors + 1 accent color
- **FORBIDDEN**: using 5+ different colors on one page without a clear design system
- Neutral colors (white, black, grey) do not count as part of the core palette

### R-30 — Do Not Clone Popular Products

- **FORBIDDEN**: building a visual that overall mimics another product without being asked
  - "Make it look like Linear" (unless the user explicitly asks for it)
  - "Make it look like Vercel/Stripe/Notion/Apple" (unless the user explicitly asks for it)
- Visual references may be used as inspiration, not as a template to copy

### R-31 — Every Decision Must Have a Reason (Write It Down)

Before finishing the design, write a **one-line reason** for every major decision:
- Why this color? Why this layout? Why this typography? Why this spacing? Why use cards? Why this illustration or icon?

If the reason cannot be written in one line, the decision is not valid and must be revisited.

---

## Part 3: Liveliness Toolkit

A filter can remove slop, but it cannot add energy. Removing slop leaves a void, and the model fills that void with its most generic output. Liveliness must be **added** deliberately.

### Three Dials (Required)

Every design must set three dials explicitly, derived from `DESIGN.md` or the Design Read:

| Dial | 1 (Calm) | 2 (Balanced) | 3 (Bold) | What it answers |
|---|---|---|---|---|
| **ENERGY** | Linear, GOV.UK | Stripe, Vercel | Awwwards, agency portfolio | How hard does this design say hello? |
| **RHYTHM** | Uniform grid, predictable | Consistent with a few breaks | Asymmetric, mixed compositions | How much do sections change from each other? |
| **MOTION** | Hover states only | Scroll-reveal, transitions | Parallax, pin, choreography | How much motion, and why? |

The anchors (Linear, GOV.UK, Stripe, Vercel, Awwwards) are taste references for judging a value, not things to imitate.

### Levers (How the Dials Become Visual Decisions)

- **One focal point per screen**: exactly one element that is clearly the most important on every screen; the rest defer to it
- **Hierarchical contrast**: size, weight, and color are differentiated on purpose, not randomly
- **Whitespace as structure**: empty space separates and sets rhythm, not leftover space
- **One deliberate accent**: one color or gesture used sparingly at the key moment. Zero accents is sterile; an accent everywhere is slop
- **Identity motif**: one pattern, gesture, or typographic voice that is specific and repeated, making the design "belong" to the product

### Design Read

Before generating, declare one line:

> Reading this as: `<page kind>` for `<audience>`, in a `<visual language>` style, dial `<ENERGY/RHYTHM/MOTION>`.

Example: *"Reading this as: B2B SaaS landing for technical buyers, with a Linear-style minimalist language, dial ENERGY 1 / RHYTHM 2 / MOTION 1."*

1. **Direction exists** (`DESIGN.md` or a brief): infer the dials from it and proceed.
2. **Direction is ambiguous**: ask exactly ONE decisive question. Example: *"Should this feel closer to Linear-clean or Awwwards-experimental?"*
3. **No direction and the user cannot be asked**: label the output *"draft without direction"*, set **ENERGY 1 / RHYTHM 1 / MOTION 1** (see R-37).

---

## Delivery Gate — Blocks 2, 3 & 4

### Block 2: Purpose-Gate (FAIL if technique appears without written purpose)

- [ ] Do gradients/glows appear as a default with no stated hierarchy or brand purpose? *(R-01)*
- [ ] Are there generic icons or icons irrelevant to their content, with no written relevance? *(R-04)*
- [ ] Is there a large monospace font, uppercase label, or a typeface chosen without a written brand-character reason? *(R-06)*
- [ ] Is there a background grid, blueprint, or dot pattern without a written visual-identity purpose? *(R-07)*
- [ ] Are arrows (`→` / `↗`) placed on almost every button purely as decoration? *(R-08)*
- [ ] Are there capsule badges with no real function, or a pill parked above the H1 holding a label the headline already says? *(R-09)*
- [ ] Is glassmorphism applied to more than 1-2 elements simultaneously? *(R-10)*
- [ ] Is a large shadow applied to every component with no written elevation reason? *(R-12)*
- [ ] Is glow applied to cards, buttons, badges, icons, backgrounds, and borders simultaneously? *(R-13)*
- [ ] Do all feature cards have identical size, icon, padding, and layout with no written hierarchy reason? *(R-14)*
- [ ] Do all elements use template animations simultaneously without a written UX purpose? *(R-19)*
- [ ] Are there generic illustrations with no written product connection? *(R-22)*

### Block 3: Liveliness (All answers must be yes)

- [ ] Are the dials set and explicit (ENERGY / RHYTHM / MOTION declared)?
- [ ] Is the output consistent with the claimed dials?
- [ ] Is there at least one clear focal point per screen?
- [ ] Is whitespace structural, not leftover?
- [ ] Is there one deliberate accent (not zero, not everywhere)?
- [ ] Is there an identity motif?
- [ ] Was a Design Read declared before generation?

### Block 4: Craftsmanship & Quality Locks (All answers must be no)

- [ ] C-1: Is there any visual or copy decision whose only justification is "it's the AI default"?
- [ ] C-2: Does any interactive element do nothing, with no clear label?
- [ ] C-3: Does any section exist only to fill an AI template, not to serve the product's content?
- [ ] C-4: Does the UI break in any state, theme, breakpoint, or without a mouse?
- [ ] C-5: Is any testimonial, statistic, or claim fabricated?
- [ ] Does the layout follow an AI template (generic Hero+cards, 3-step How It Works, Trusted By logo bar, bento-grid, fake terminal, 3 pricing columns, 4-column footer)? *(R-05)*
- [ ] Are all elements made pill-shaped with no radius variation? *(R-11)*
- [ ] Are CTAs still generic (Get Started, Learn More, Try Now, Explore, Discover)? *(R-15)*
- [ ] Are there any AI marketing buzzwords (AI Powered, Seamless, Revolutionary, Cutting Edge)? *(R-16)*
- [ ] Does the design still feel generic even if the logo and product name are swapped? *(R-20)*
- [ ] Was dark mode forced as a default without a branding/user reason? *(R-21)*
- [ ] Does the color palette exceed 2-3 core colors + 1 accent without a clear design system? *(R-29)*
- [ ] Does the overall design look like a clone of another popular product? *(R-30)*
- [ ] Is there any major visual decision whose reason cannot be written in one line? *(R-31)*

If even one answer is **yes** (or **no** in Block 3), do not deliver. Fix it, re-run the gate, and only then ship.

