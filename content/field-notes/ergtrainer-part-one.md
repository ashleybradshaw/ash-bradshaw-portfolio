---
title: "ErgTrainer, Part One: Two distances and tablet screens"
seoTitle: "ErgTrainer Part One: Tablet-first UX for indoor cycling"
navTitle: "ErgTrainer, Part One"
slug: "ergtrainer-part-one"
summary: "Designing an indoor cycling app when you are not a cyclist: smartwatch-style bento blocks, two-distance UX, audio cues and disciplined MVP branding."
publishedAt: "2026-12-26"
category: "Design engineering"
subject: "ErgTrainer"
cardTitle: "Two distances and tablet screens"
tags: ["ergtrainer", "product-design", "design-engineering", "tablet-first", "mvp"]
featured: false
draft: false
demo: false
coverImage: "/field-notes/ergtrainer-part-one/cover.webp"
coverAlt: "ErgTrainer Part One hero artwork showing an indoor cyclist on a trainer alongside two ErgTrainer tablet screens."
relatedWork: ergtrainer
---

![ErgTrainer ride screen on a landscape tablet showing 193 watts, the live dial and the interval bar.](/field-notes/ergtrainer-part-one/image-1.webp "ErgTrainer landscape tablet ride screen.")

Full disclosure up front: I am not a cyclist. My Build Partner is the one who rides through winter on an indoor trainer, knows the hardware inside out and spotted the gap.

Coming in as an outsider turned out to be an advantage. When you do not live inside cycling spreadsheets every week, you spot jargon immediately. The whole challenge was turning raw trainer metrics into a clear story on screen without drowning the rider in noise.

## Designing for two completely different distances

Most indoor training apps drop every metric onto the same flat grid and call it a day. When we rebuilt the early demo, we realised a rider actually uses the app in two completely different physical states.

Before and after a session, the tablet is **in your hand**, five inches from your face. You are browsing Home, picking a workout, tweaking a plan or checking stats.

For those screens, we borrowed from smartwatch UI logic: tight, self-contained pockets of information arranged in a **modular bento grid**. Every marker gets its own clear block that reorganises cleanly between portrait and landscape.

Once you clip in and start pedalling, the tablet leaves your hands. It is on a stand or a table three to six feet away, and you are breathing hard with sweat on your forehead. At that distance, subtle layouts disappear.

The ride screen strips right back to high-contrast live figures, one primary action per view, a ±5% **Nudge** when a block feels slightly off and an ERG bailout if your legs stall.

Because you are not staring at the glass the whole time, we also built **synthesised Web Audio chimes** (zero audio asset files, with a ride-only mute toggle) so you hear interval shifts before you look up.

![ErgTrainer Home dashboard on a landscape tablet, arranged as a modular bento grid.](/field-notes/ergtrainer-part-one/image-2.webp "ErgTrainer Home bento grid on a landscape tablet.")

## Why tablet-first came before mobile

This is not an app you keep in your pocket. It is an app you look at while riding indoors, usually on a budget tablet propped on a stand. Starting on mobile would have forced cramped layout workarounds from week one.

Instead of stretching a phone UI onto a bigger screen, we designed **phone, tablet portrait and tablet landscape** as three separate layouts. The tier is decided by the shortest side (`min(w, h) >= 600`), so a sideways phone never accidentally inherits a tablet grid.

Across 834, 1024, 1194 and 1366 tablet widths, dashboards lock into modular 4, 5, 6 or 7 track bento boards, while auth and onboarding stay zero-scroll even with the keyboard open at `1024x715`. We also binned the ramp test and replaced legacy acronyms with one plain whole-number effort score: **LOAD**.

![ErgTrainer Plan screen on a landscape tablet, with the week laid out in modular blocks.](/field-notes/ergtrainer-part-one/image-3.webp "ErgTrainer Plan screen on a landscape tablet.")

## MVP branding: fast without looking cheap

I treat early product identity as its own discipline: **MVP branding**. Moving fast does not mean sloppy or generic. It means leaning on experience to pick high-contrast, opinionated colours and UI patterns that hold together immediately instead of spending three months nudging quiet greys.

For ErgTrainer, the launch accent is moving to a strong light pink inspired by the Giro d'Italia championship jersey (`maglia rosa`), giving the UI an anchor cyclists recognise straight away.

> Good branding breathes in and out: you breathe in the visual system, and you breathe out the words.

Even though I do not ride, we studied how cyclists actually talk and named all 13 workouts after real European climbs and roads (Lake Annecy, Col de Vence, Peyresourde, Mont Ventoux, Mur de Huy) rather than "Workout 1" and "Workout 2".

Give someone a mountain to latch onto and a 45-minute winter session feels like a proper ride.

---

In Part Two, I will cover the companion launch website: pure CSS motion, coded ride cards instead of heavy video loops and building our first web auth and checkout flow.

You can explore the [ErgTrainer case study](/works/ergtrainer) or click through the [interactive app demo](https://ergtrainer-frontend.vercel.app/auth/welcome).
