---
title: "ReadyGo: It's not a coach. It's not a tracker."
seoTitle: "ReadyGo: not a coach, not a tracker"
navTitle: "ReadyGo, Not a Coach"
slug: "readygo-not-a-coach-not-a-tracker"
summary: "How I designed and prototyped ReadyGo using a parallel AI workflow, LLM-ready design tokens and strict MVP scope control."
publishedAt: "2026-07-14"
updatedAt: "2026-12-18"
category: "Product craft"
subject: "ReadyGo"
cardTitle: "It's not a coach. It's not a tracker."
tags: ["readygo", "product-design", "ai-workflow", "design-systems", "mvp"]
featured: true
draft: false
demo: false
coverImage: "/field-notes/readygo-not-a-coach-not-a-tracker/cover.webp"
coverAlt: "Cyclist leaning over a road bike on an indoor trainer in a pale grey studio, beside the ReadyGo arrow mark, with the words It's not a coach. It's not a tracker."
---

Most running and cycling apps obsess over the workout itself or the charts afterwards. ReadyGo is built for the ten or fifteen minutes before you even put your trainers on.

You know the moment. A gap opens up in the day and the mental faff starts immediately. Shall I go out? Where should I head? What's the weather doing? Have I got enough time? By the time you've checked two forecasts and scrolled through old routes, the window has closed and you stay indoors.

ReadyGo lives in that gap between thinking about going and actually heading out of the door.

## Framing the problem before opening Figma

When my Build Partner and I started on ReadyGo, our second product together, the hardest UX challenge was restraint.

A pre-activity app for runners and cyclists can snowball fast. Weather radar, turn-by-turn routing, nutrition, kit checklists, live tracking, social feeds. Before long you've built another heavy fitness platform nobody has the energy to open on a wet Tuesday evening.

We anchored the MVP to one problem statement: generate a usable session plan fast enough that opening the app becomes a habit, rather than another task on your list. Every screen, decision point and interaction had to pass that single test.

Here's how the core flow works:

- You build a personal activity profile covering run or cycle, weather tolerance, route type and favourite locations.
- GOAI, the thinking engine behind the app, turns that profile into a ready-to-go session in seconds: route, conditions and effort level.
- You open the app, make a couple of quick calls and go.

![Five ReadyGo phone screens in a row: the first profile prompt on Basecamp, the Hello, name setup with run or cycle, location for routes and current location, the GOAI loading screen, the Ready? profile summary, and the Settings screen with general, how it works and account options.](/field-notes/readygo-not-a-coach-not-a-tracker/07-profile-setup-and-settings.webp "Profile setup and Settings: building a personal activity profile, from the first profile prompt through to Settings.")

It's not a coach. It's not a tracker. It removes the last excuse stopping you from getting out of the door.

![Low-fidelity blueprint titled ReadyGo onboarding flow, showing five phone screens in a row joined by arrows, from the welcome screen through the intro and profile setup steps, on a grid background with spacing notes.](/field-notes/readygo-not-a-coach-not-a-tracker/01-onboarding-flow.webp "Onboarding flow, part 1: five screens that take a new user through setup.")

![Low-fidelity blueprint titled ReadyGo onboarding flow part 2, showing five phone screens joined by arrows, from sign-in and activity preferences through the home screen with Basecamp, Saved and Settings tabs, to the Settings screen.](/field-notes/readygo-not-a-coach-not-a-tracker/02-onboarding-flow-part-2.webp "Onboarding flow, part 2: onboarding continues through to Settings.")

![Five ReadyGo phone screens in a row: What is ReadyGo with READY over two people preparing a bike, Location access with SET over a wet road, Setting up with GO over a motion-blurred runner, Create account with Apple, Google or email, and Successful with a name and location.](/field-notes/readygo-not-a-coach-not-a-tracker/06-onboarding-and-account.webp "Onboarding and account: the READY, SET, GO intro screens, then creating an account.")

## Running design and build in parallel

ReadyGo also became a proper stress test for a lean, AI-assisted product workflow under real conditions.

Instead of handing static Figma frames over a wall and waiting a week, we wired up a parallel stack:

- **Figma** for system design and structure.
- **Cursor and Claude Code** for rapid prototyping and front-end scaffolding.
- **Linear** for task tracking.
- **Gemini and Claude** for fast ideation and copy refinement.

Low-fidelity UI components came straight out of the design system and went into coded sandbox environments for testing the same day. Work that usually eats a week of back-and-forth compressed into a single day. Full screen design took two days. Interactive feature prototypes for user testing took one and a half.

![Low-fidelity blueprint titled ReadyGo app flow part 3, showing five phone screens joined by arrows, from the Basecamp home screen through a loading screen, session options and a route map with turn-by-turn steps, to the Session finished summary.](/field-notes/readygo-not-a-coach-not-a-tracker/03-app-flow-part-3.webp "App flow, part 3: the in-app journey from Basecamp to Session finished.")

![Five ReadyGo phone screens in a row: the Basecamp home with a weekly miles chart and a red Ready button, the GOAI loading screen, GOAI Built This Session with route details and rebuild shorter or longer, the map with turn-by-turn directions, and Session Finished with an enjoyment rating.](/field-notes/readygo-not-a-coach-not-a-tracker/08-core-app-screens.webp "Core app screens: Basecamp, GOAI building the session, the route summary, the map with turn-by-turn directions and Session Finished.")

One early decision kept that pace clean: we built the design system for LLM token pipelines from day one. Size, spacing, colour, movement and layout were structured for codebase handover from the start, so fast prototyping didn't turn into messy throwaway UI.

## Keeping the brand in the same moment

Visual production followed the same rule as the UX. Using Adobe Firefly, I built a tight library of twenty images and five short videos focused on the preparation moment: people getting ready, lacing up, checking the weather, rather than athletes already mid-stride.

That distinction mattered. If the product exists for the ten minutes before you move, the brand belongs in that exact headspace too.

![ReadyGo brand board: the READY GO logo lockup and the arrow mark in black and in red, green and black, above a moodboard of a grainy teal and white gradient, a motion-blurred runner, a woman tying her shoe on a box, and a cyclist with a lime arrow overlay.](/field-notes/readygo-not-a-coach-not-a-tracker/05-brand-and-moodboard.webp "Brand and moodboard: the ReadyGo logo and arrow mark, with imagery focused on the moment before you move.")

## Testing with real users

At the time of writing in July 2026, ReadyGo is in public beta on Google Play at V0.1, with iOS in review. Eight early users are three weeks into a structured four-week usability programme across Android and iOS, covering onboarding, session generation, route usability and repeat behaviour.

Feedback is collected directly inside the app, tied to the exact screen and session stage where friction happens, alongside video interviews and prototype testing sessions. Alongside the beta, a six-week rollout across Instagram, X, Reddit, blog and email was under way, targeting 1,500 users before full public release and a build-in-public phase.

![Low-fidelity blueprint titled ReadyGo app flow part 4, showing saved session and profile screens, help and settings panels including a feedback form, beside swatches for the feedback system colours and product feature colours and a live render of the READY to map screen.](/field-notes/readygo-not-a-coach-not-a-tracker/04-app-flow-part-4.webp "App flow, part 4: saved sessions and settings, with the feedback system colours, product feature colours and a live render of the READY to map screen.")

## The "so what"

AI tools give you speed, which only helps if you're shipping the right thing. Three habits made ReadyGo hold together:

- **Keep the MVP tied to one job.** Any feature that didn't shorten the ten-minute pre-run hesitation stayed out.
- **Structure tokens before chasing velocity.** Tokenising spacing, colour and motion upfront stopped rapid code builds from drifting away from the design system.
- **Collect feedback in context.** Capturing reactions inside the live flow gave us sharper evidence than surveys sent days later.

ReadyGo sits in my portfolio as proof of what a modern design and AI workflow looks like when real users are tapping through it.

> NOTE: Update (December 2026): ReadyGo is an outdoor app, so we've lined up the full public launch for summer 2027.
