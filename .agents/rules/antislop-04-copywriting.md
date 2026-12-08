---
trigger: model_decision
description: "Anti Slop copywriting rules: AI writing tells, tone, voice, rhythm, honesty, markdown hygiene. Load when writing or editing any marketing copy, landing page text, product copy, or prose meant for people to read."
---

# Anti Slop — Copywriting Rules

> Part of the antislop system. Load together with the core rules. This covers copy and text: headlines, CTAs, tone, value propositions, and the patterns that make AI-written prose easy to spot.

Two rules apply to everything below:
- **Never invent facts** (R-17, R-36, R-38). A rewrite adds no fact, name, number, date, quote, or citation that is not in the source or supplied by the user. If a sentence needs real detail, ask for it or write the plain version without it.
- **Do not over-sterilize.** Avoiding AI patterns is half the job. Copy with no voice is as obviously machine-made as copy full of AI tells (R-37).

---

## Tone & Voice

### Empty AI Vocabulary
- **Pattern:** verbs and abstract nouns stacked to sound impressive: *unlock, elevate, empower, delve, showcase, testament, landscape (abstract), journey, robust, game-changer, next-level, seamless, cutting-edge, revolutionary*
- **Why it reads as AI:** signals intent to impress, not intent to inform
- **Before:** "Unlock the power of seamless collaboration to elevate your team's journey to the next level."
- **After:** "Work with your team in one shared space."
- **Rule:** R-16, R-36

### Significance Inflation
- **Pattern:** "the future of X", "marking a pivotal moment", "a testament to", "revolutionizing", "a new era of"
- **Why it reads as AI:** the claim has no evidence, and the sentence reads the same no matter what the product does
- **Before:** "Our platform is marking a pivotal moment in the evolution of team productivity."
- **After:** "Our platform cuts the time your team spends on status meetings."
- **Rule:** R-36, C-5

### Empty Claims and Social Proof with No Evidence
- **Pattern:** "Trusted by thousands of teams", "industry-leading", "world-class", "loved by customers everywhere"
- **Why it reads as AI:** a trust claim without evidence is a confession
- **Before:** "Trusted by thousands of teams worldwide. Industry-leading technology loved by customers everywhere."
- **After:** "Used by the support teams at [customer names, only if real]."
- **Rule:** R-17, R-18, R-36, C-5

### Weasel Attributions
- **Pattern:** "Experts say", "industry observers", "people report", "leading analysts believe" with no one named
- **Before:** "Experts say this approach dramatically improves conversion."
- **After:** Name the source or cut the sentence.
- **Rule:** R-36, C-5

### Persuasive Authority Tropes
- **Pattern:** "at its core", "the real question is", "what really matters", "fundamentally", "the deeper issue"
- **Before:** "At its core, what really matters is whether your team can move faster."
- **After:** "Whether your team can move faster depends on how quickly you can merge changes."
- **Rule:** R-36

### Chatbot Closers
- **Pattern:** "I hope this helps!", "Let me know if you have any questions", "Would you like me to expand on this?"
- **Why it reads as AI:** conversation artifacts pasted into a deliverable
- **Before:** "Here is an overview of our pricing. I hope this helps!"
- **After:** "Here is our pricing. The Starter tier includes three seats and community support."
- **Rule:** R-36

### Fake-Candid Openers
- **Pattern:** "Honestly?", "Let's be honest", "Here's the thing", "Real talk"
- **Before:** "Is it worth the price? Honestly? It depends on how often you'll use it."
- **After:** "Whether it is worth the price depends on how often you'll use it."
- **Rule:** R-36

### Signposting Announcements
- **Pattern:** "Let's dive in", "Here's what you need to know", "In this article we'll explore", "Without further ado"
- **Before:** "Let's dive into how caching works in Next.js. Here's what you need to know."
- **After:** "Next.js caches data at multiple layers, including request memoization, the data cache, and the router cache."
- **Rule:** R-36

### All-Caps Emphasis
- **Pattern:** a whole sentence, clause, or phrase in ALL CAPS inside a paragraph to shout emphasis
- **Before:** "This is our last chance to win this customer, and WE MUST ACT IMMEDIATELY."
- **After:** "This is our last chance to win this customer. If we do not respond today, they will choose a competitor."
- **Rule:** R-36
- **Not a ban:** a genuine headline, a deliberately shouted line in a voice that shouts, or a single all-caps word used once as an accent. The tell is caps used sentence after sentence.

### Actorless Passive
- **Pattern:** passive voice with the actor deleted: "the decision was made", "the pricing page has been updated", "mistakes were made"
- **Before:** "The pricing page was updated to reflect the new tiers."
- **After:** "We rewrote the pricing page to show the new tiers."
- **Rule:** R-02
- **Not a ban:** passive is correct when the actor is unknown, irrelevant, or deliberately withheld.

### Inanimate Subject, Human Verb
- **Pattern:** an abstraction given agency: "the data tells us", "the design decides", "the roadmap wants to focus"
- **Before:** "The dashboard understands what your team needs and surfaces the right numbers."
- **After:** "The dashboard opens on the three metrics your team checks every morning."
- **Rule:** R-02, R-16

---

## Rhythm & Structure

### Rule of Three Overuse
- **Pattern:** every idea forced into a group of three: "innovation, inspiration, and insights"
- **Before:** "They'll leave with innovation, inspiration, and industry insights."
- **After:** "The event includes talks, panels, and time for informal networking between sessions."
- **Rule:** R-05, R-36

### Negative Parallelism and Tailing Negations
- **Pattern:** "It's not just X, it's Y", "Not only X, but also Y", and clipped fragments: "no guessing", "no wasted motion"
- **Before:** "It's not just a dashboard, it's a command center."
- **After:** "The dashboard shows the data you select."
- **Rule:** R-36

### Aphorism Formulas
- **Pattern:** "X is the language of Y", "X is the currency of Z", "X is not a tool but a mirror"
- **Before:** "Symmetry is the language of trust."
- **After:** "Symmetric layouts feel more predictable to users."
- **Rule:** R-36

### Staccato Drama
- **Pattern:** a run of short declarative fragments: "It had no preference. No prior. No nostalgia."
- **Before:** "Then the old rules were gone. No templates. No defaults. No safety."
- **After:** "The old rules no longer applied, and every page had to be designed from scratch."
- **Rule:** R-36

### Synonym Cycling
- **Pattern:** swapping synonyms to avoid repeating a word: "fast... quick... speedy"
- **Before:** "The checkout is fast. The process is quick. The flow is speedy."
- **After:** "The checkout is fast. Everything happens in three clicks."
- **Rule:** R-36

### False Ranges
- **Pattern:** "from X to Y" where X and Y are not on a meaningful scale: "from onboarding to scale"
- **Before:** "From first touch to final invoice, and everything in between."
- **After:** "Handles quotes, invoices, and payment reminders."
- **Rule:** R-36

---

## Honesty & Evidence

### Fabricated Specifics
- **Pattern:** invented numbers, testimonials, names, dates, or features that look realistic
- **Before:** "Trusted by 10,000+ teams. 'Antislop cut our review time in half.' - Sarah Chen, VP Engineering at [fictional company]."
- **After:** If no real customer exists, write no number and no quote.
- **Rule:** R-17, R-18, R-36, R-38, C-5

### Speculative Gap-Filling
- **Pattern:** "the company was likely founded in the 1990s", "she maintains a low profile"
- **Before:** "While specific details are limited, the founder likely started small."
- **After:** "The founding details are not documented in our sources." (Or omit entirely.)
- **Rule:** R-17, R-36

### Generic Positive Conclusion
- **Pattern:** "The future looks bright", "Exciting times lie ahead", "This is a major step in the right direction"
- **Before:** "The future looks bright for our customers as we continue our journey toward excellence."
- **After:** Cut the sentence. End on the last concrete fact, or state real plans if they exist.
- **Rule:** R-36

---

## Hygiene & Markdown

### Em Dashes
- **Pattern:** the em dash character (`—`) used as an aside or connector
- **Rule:** R-02 forbids the em dash in any text. Replace with: a period, a comma, a colon, parentheses, or restructure the sentence. Also catch spaced em dashes (` — `) and double hyphens (` -- `).
- **Before:** "The policy — announced without warning — affects thousands of workers."
- **After:** "The policy, announced without warning, affects thousands of workers."

### Boldface Overuse
- **Pattern:** every key term bolded mechanically: **"OKRs**, **KPIs**, **BMC**"
- **Before:** "It blends **OKRs**, **KPIs**, and **visual strategy tools** for planning."
- **After:** "It blends OKRs, KPIs, and visual strategy tools for planning."
- **Rule:** R-36

### Excessive Quotation Marks
- **Pattern:** long text studded with quotation marks for terms that do not need quoting
- **Before:** "The 'solution' 'streamlines' your 'workflow' so you can 'focus' on 'what matters.'"
- **After:** "The solution streamlines your workflow so you can focus on what matters."
- **Rule:** R-36

### Inline-Header Lists
- **Pattern:** list items starting with a bolded header followed by a colon: "- **User Experience:** The UX has been improved"
- **Before:** "- **Performance:** Load times are faster."
- **After:** "The update speeds up load times."
- **Rule:** R-36

### Emojis in Headings
- **Pattern:** decoration emojis leading headings or bullets: 🚀 Launch, 💡 Key insight, ✅ Next steps
- **Before:** "🚀 **Launch Phase:** The product ships in Q3"
- **After:** "The product ships in Q3."
- **Rule:** R-36

### Filler Phrases
- **Pattern:** "In order to" for "to", "Due to the fact that" for "because", "It is important to note that" for nothing
- **Before:** "In order to achieve this goal, it is important to note that we need more data."
- **After:** "To reach this goal, we need more data."
- **Rule:** R-36

### Excessive Hedging
- **Pattern:** multiple qualifiers stacked on one claim: "could potentially possibly", "may perhaps"
- **Before:** "This could potentially possibly be the reason the feature went unused."
- **After:** "This may be why the feature went unused."
- **Rule:** R-36

---

## What NOT to Flag

A clean human writer can hit several patterns above without any AI involvement. These are **not** reliable indicators on their own:
- Perfect grammar and consistent style
- Mixed casual and formal registers
- "Bland" or "robotic" prose without specific AI tells
- Formal vocabulary (AI overuses *specific* words, not all fancy words)
- Common transition words in isolation (one "however" is not a tell)
- Em dashes alone (editors use them; it counts only inside a cluster)
- One short emphatic sentence

**Look for clusters, not isolated tells.**

---

## Copywriting Skill Checklist

Run these when the task is copy work. Every line must be true:

- [ ] No fabricated numbers, testimonials, names, dates, or claims; everything real or a labeled placeholder (R-17, R-18, R-36, R-38)
- [ ] Buzzwords from R-16 and the Empty AI Vocabulary list replaced with specific, evidenced language
- [ ] No em dashes in the output (R-02)
- [ ] No excessive quotation marks: quotes only where they carry meaning (R-36)
- [ ] No all-caps emphasis clauses: emphasis written into the sentence (R-36)
- [ ] Every sentence names its actor: no actorless passive, no abstraction given a human verb (R-02, R-16)
- [ ] CTAs specific to the action, not generic templates (R-15)
- [ ] No AI-rhythm tells: no forced rule of three, no negative parallelism, no staccato drama, no aphorism formulas, no false ranges (R-36)
- [ ] Voice present: the copy has a real voice, not a sterile default (R-37)
- [ ] Read aloud: the copy sounds like a person wrote it, not like a model padded it

