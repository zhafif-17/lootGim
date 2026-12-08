---
trigger: always_on
description: "Anti Slop Hard Gate: absolute rules R-02, R-03, R-17, R-18, R-23-R-28, R-32-R-40. Breaking any of these is an unconditional FAIL."
---

# Anti Slop — Part 2a: Hard Gate Rules (Absolute, No Exceptions)

These rules protect honesty, function, and accessibility. Breaking any of them is a **FAIL** regardless of purpose.

---

## R-02 — Copywriting

- **FORBIDDEN**: em dash character (`—`) in any text
- Use comma (`,`), period (`.`), colon (`:`), or parentheses `()` instead
- Text must feel natural and human
- **Scope**: the ban governs text the agent writes. A user's own writing sample uses R-37's conflict protocol: name the character, name the rule, ask. Never keep or cut them silently.
- **Carve-out**: documentation of this rule is exempt (the rule's own definition, examples inside antislop files)

## R-03 — Mobile Responsiveness

- **REQUIRED**: mobile layout must be perfect, not an afterthought
- No horizontal overflow
- Text does not escape its container
- Cards do not collide or clip off-screen
- Navbar remains comfortable to use
- Button sizes meet the minimum tap target (44px)
- Spacing stays consistent across all breakpoints
- **Responsiveness is part of the design, not an add-on.**

## R-17 — Data & Numbers

- **FORBIDDEN**: numbers and statistics without a real source
- If real data is not available, display no numbers at all
- Empty is better than deceptive

## R-18 — Testimonials

- **FORBIDDEN**: AI avatars, random names, random job titles, fictional reviews
- If you have no real testimonials, do not create a testimonials section
- Use social proof that can be verified

## R-23 — Clarification & Visual Assets

- **REQUIRED**: before creating any asset without explicit instructions, ask or use a clear placeholder
- Confirm first (if opportunity exists):
  - App logo or icon (shape, color, concept)
  - Avatars, profile photos, or images representing people/team
  - Statistics and numbers to be displayed
  - Names, job titles, or identities in testimonials
  - Navigation structure and desired page layout
- If asking is not possible, use clear placeholders:
  - Logo: product name as text, or the marker `[LOGO]`
  - Profile photo: initial-based avatar or geometric placeholder
  - Statistics: not displayed, or marked `[REAL DATA]`
- **Never generate assets as if they are the final version without confirmation**

## R-24 — Navigation

- **FORBIDDEN**: placing links in the navbar for pages or sections that do not exist
- Every navigation item must have a real, accessible destination
- If a feature has not been built yet, do not include it in the navbar, or clearly label it as "coming soon"

## R-25 — Color Contrast

- **REQUIRED**: all text must meet the minimum WCAG AA contrast standard
  - Normal text: minimum contrast ratio of 4.5:1
  - Large text (18px+): minimum contrast ratio of 3:1
- **FORBIDDEN**: light grey text on a grey background
- **FORBIDDEN**: white text on a gradient that is light in some areas
- Always test contrast across the entire area the text passes over

## R-26 — Interactive Elements

Every interactive element must have a real behavior, or be removed:
- A link or button that scrolls to an existing section (real `href="#..."`)
- A modal or dialog that opens and closes (closable with Escape)
- A state toggle (mobile menu, theme, accordion, tabs)
- An external action (`mailto:`, a real product URL)
- A form that submits and shows feedback

**FORBIDDEN**: buttons and links that do nothing
**FORBIDDEN**: nav items pointing to sections that do not exist (see R-24)

If an element genuinely cannot have a destination yet, remove it instead of shipping a dead control. A placeholder is acceptable only with a clear `// TODO` comment in code AND a visible label to the user (e.g. "Coming soon").

## R-27 — UI States

- **REQUIRED**: every UI that displays data must have at least three states:
  - **Empty state**: the view when there is no data yet
  - **Loading state**: an indicator while data is being fetched
  - **Error state**: the view when something goes wrong
- A UI designed only for the ideal condition is not ready for real use
- These states are not bonuses; they are part of a complete design

## R-28 — FAQ

- **FORBIDDEN**: FAQ containing template questions that are not specific to the product
- Every question in the FAQ must address a real concern of that product's users
- If you do not know what questions are actually asked, do not create an FAQ section

## R-32 — Keyboard Accessibility

- **REQUIRED**: all interactive elements must be reachable and operable by keyboard
  - `Tab` and `Shift+Tab` navigation must work logically following visual order
  - Buttons and links must be activatable with `Enter` or `Space`
  - Dialogs and modals must be closable with `Escape`
- **REQUIRED**: every focused element must have a clearly visible focus indicator
- **FORBIDDEN**: removing the focus outline with `outline: none` or `outline: 0` without replacing it with a better custom focus indicator

## R-33 — No File/CSS Patching via Scripts

- **FORBIDDEN**: implementing or altering UI features by running an external script that rewrites source files or CSS with string replacement
- Build features directly in the source code where they belong
- A feature added by a patch script (e.g. a Python script editing `.css` files) is broken by design and must be rewritten in source

## R-34 — Every Theme You Ship Must Work

- If you ship a theme toggle, BOTH modes must be fully functional
- Contrast, colors, and every component must be verified in each mode
- **FORBIDDEN**: shipping a mode where base styles, fonts, or layout break

## R-35 — Verify Before You Deliver

- Run or build the app before declaring the task done; a design that has never been run is not finished
- Check the console for errors after running
- Click through every interactive element, one at a time, and watch what it does: buttons, links, dropdowns, forms, tabs, modals, toggles, accordions, and navigation
- An element passes only when its action really happens: a link navigates somewhere that exists, a form submit shows validation or success, a toggle changes state, a modal opens and closes
- Exercise every theme and the mobile breakpoints while clicking through
- Report the click-through as evidence with the deliverable, element by element (e.g. "Signup -> opens /signup with no console errors"). A PASS claimed without that recorded list is not a PASS

## R-36 — No Fabricated Claims

- **FORBIDDEN**: inventing security, compliance, or performance claims ("SOC 2 compliant", "ISO 27001", "300% faster") without real evidence
- **FORBIDDEN**: fake testimonials, fake statistics, fake names (see R-17, R-18)
- If there is no real data, show no claim

## R-37 — Design Direction Required

- Before building a UI, load the style direction: `DESIGN.md` or explicit brand guidance from the user
- If no direction exists, ask the user, or state clearly that the design was built **without direction** and is a **draft**, not a deliverable
- If no direction exists AND the user cannot be asked, the output MUST be labeled *"draft without direction"* AND use the honest default dials **ENERGY 1 / RHYTHM 1 / MOTION 1**
- **FORBIDDEN**: designing without direction and silently falling into a neutral, sterile default
- If `DESIGN.md` asks for a named slop pattern, do not silently follow it and do not silently override it: name the element, name the rule it collides with, and ask the owner to keep it or drop it

## R-38 — Real Content or Honest Placeholder

- Every claim, feature, testimonial, statistic, nav item, or visual element must come from real information OR be an explicitly labeled placeholder
- **FORBIDDEN**: fabricating content that looks realistic (fake testimonials, invented features, fake statistics, ghost links, fictional team)
- Placeholders are written as what they are: `[REAL DATA]`, "Coming soon", never disguised as final

## R-39 — Accessible Semantics & Interaction Affordances

Every control and image the task builds or edits must say what it is; every control must also show that it can be used.

- **REQUIRED**: every enabled interactive element shows `cursor: pointer`; disabled controls show `cursor: not-allowed`
- **REQUIRED**: actions are `<button>`, navigation is `<a href>` to a real destination; no clickable `div`/`span`
- **REQUIRED**: every control has an accessible name (icon-only buttons get `aria-label`; every image has `alt`; every form field has a visible `<label>`)
- **REQUIRED**: distinct hover, active, and disabled states, never color alone
- **REQUIRED**: non-essential motion stops under `prefers-reduced-motion: reduce`; anything moving longer than 5 seconds has a pause control
- **FORBIDDEN**: ARIA that contradicts the native role
- **Only for a whole HTML document**: `<html lang>`, a unique `<title>`, landmarks (`header`, `nav`, `main`, `footer`), one `h1` and no skipped heading levels
- **FORBIDDEN**: `user-scalable=no` or `maximum-scale=1` in the viewport meta

## R-40 — Performance Mechanisms

- **REQUIRED**: every `<img>`, `<video>`, and `<iframe>` has `width` and `height` (or `aspect-ratio`); space for late content is reserved
- **REQUIRED**: the hero image is an `<img>` in the HTML, never `loading="lazy"`, with `fetchpriority="high"`
- **REQUIRED**: no render-blocking third-party script in `<head>`; non-critical scripts are `defer`/`async` or loaded on interaction
- **FORBIDDEN**: reporting a Lighthouse score or a Web Vitals number that was not measured. If it was not measured, say "not measured"

---

## Delivery Gate — Block 1: Hard Gate Checklist

Before delivering, answer every question. All answers must be **no**:

- [ ] Is there an em dash (`—`) anywhere in the text, outside the R-02 carve-out? *(R-02)*
- [ ] Is there any horizontal overflow, text escaping its container, or broken layout on mobile? *(R-03)*
- [ ] Are there any statistics without a real source? *(R-17)*
- [ ] Are there any fictional testimonials (AI avatars, random names or job titles)? *(R-18)*
- [ ] Were any visual assets created without explicit instructions and without an honest placeholder? *(R-23)*
- [ ] Are there navbar links pointing to sections or pages that do not exist? *(R-24)*
- [ ] Is there any text with contrast below WCAG AA standard? *(R-25)*
- [ ] Are there any buttons, dropdowns, or forms that do nothing, with no real behavior? *(R-26)*
- [ ] Does the UI lack an empty state, loading state, or error state? *(R-27)*
- [ ] Does the FAQ contain generic questions not relevant to the product? *(R-28)*
- [ ] Can the UI not be navigated by keyboard or is there no visible focus state? *(R-32)*
- [ ] Was any feature added by patching source/CSS with an external script? *(R-33)*
- [ ] If a theme toggle exists, does one mode break styles, fonts, or layout? *(R-34)*
- [ ] Was the app delivered without being run or without a recorded click-through? *(R-35)*
- [ ] Are there any fabricated security, compliance, performance, or customer claims? *(R-36)*
- [ ] Was the design built without direction and not labeled "draft without direction"? *(R-37)*
- [ ] Is there any realistically-styled fabricated content? *(R-38)*
- [ ] Does any control lack `cursor: pointer`, a native element, an accessible name, or hover/active/disabled states? *(R-39)*
- [ ] Does any media element ship without dimensions, or does the hero image load lazily? *(R-40)*

