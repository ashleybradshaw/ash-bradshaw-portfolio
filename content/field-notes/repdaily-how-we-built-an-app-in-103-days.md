---
title: "RepDaily: How we built a mobile app in 103 days"
seoTitle: "RepDaily: how we built an app in 103 days"
navTitle: "RepDaily in 103 Days"
slug: "repdaily-how-we-built-an-app-in-103-days"
summary: "How two of us took RepDaily from a camera press-up counter idea to a 40+ screen mobile product, brand and habit loop in 103 days."
publishedAt: "2026-04-27"
updatedAt: "2026-12-18"
category: "AI and craft"
subject: "RepDaily"
cardTitle: "How we built a mobile app in 103 days"
tags: ["repdaily", "mobile-app", "product-design", "habit-loop", "ai"]
featured: false
draft: false
demo: false
coverImage: "/field-notes/repdaily-how-we-built-an-app-in-103-days/cover.webp"
coverAlt: "Six RepDaily phone screens angled on a lime green swirl background, showing the day streak, 10K PowerPath, workout summary, results you can expect, set 12 rep counter and workouts screens."
relatedWork: repdaily
---

RepDaily started with a small, slightly daft question: could we use a phone camera to count press-ups properly?

No grand roadmap. No big agency team. Two of us: me and my Build Partner.

103 days later, that rough thought had turned into a fully designed product: over 40 screens, a structured workout system, a gamification layer, brand identity, website, CRM and launch setup. The shift that made it work came down to framing the right problem early.

![Short looping animation in a lime duotone of people doing press-ups at home with a phone laid on the floor in front of them, with the RepDaily arrow mark in the centre.](/field-notes/repdaily-how-we-built-an-app-in-103-days/01-camera-push-up.webp "Camera rep counting: the phone sits on the floor and counts every press-up automatically.")

## From a novelty feature to a habit system

We spotted the trap early on. "Track press-ups" is a party trick. People try it twice, grin at the camera, and forget the app is on their phone.

The real job was "make people come back tomorrow".

That single reframing shaped everything. Every screen, prompt and workout mode had to reinforce one core loop:

**Open app -> Do workout -> Get feedback -> See progress -> Come back.**

Even the supporting features earn their place by pulling users back into that loop.

![Core loop map running from Start Loop and RepCam to Freestyle, 10k Pushups, Ultra Task, Achievement type and 1 Million Pushups, with Progression and Rep Tier branching below and loops back to the dashboard, workouts, streaks and settings.](/field-notes/repdaily-how-we-built-an-app-in-103-days/02-core-loop-map.webp "Core loop map: every feature earns its place by pulling users back into the loop.")

## Mapping the product before touching polished UI

Before designing polished screens, I went heavy on functional flows. A lot of them:

- Signup and onboarding loop
- Core action loop
- Free and paid dashboard loops
- Feature ecosystem map (full app footprint and touch points)
- App lifespan flow
- A 7 to 10 month product timeline and expansion-ready feature map

Working at that level forced us to answer the awkward questions upfront. Where do people drop off? What brings them back after a missed day? How do free and paid features sit together without overlapping? Sorting that out on flow maps saved weeks of rework once we moved into UI.

![Onboarding and acquisition user flow, from user discovery on app stores and social channels through download, app intro, login or account creation, calibration and the subscription loop, ending at the free or paid dashboard.](/field-notes/repdaily-how-we-built-an-app-in-103-days/03-onboarding-flow.webp "Onboarding and acquisition flow: from discovering RepDaily to the first dashboard.")

![Free dashboard user flow, with the free dashboard branching into calibration, highlights, Ultra Task, streaks, freestyle, achievements and stats, plus upgrade paths to paid through account loops.](/field-notes/repdaily-how-we-built-an-app-in-103-days/04-free-dashboard-flow.webp "Free dashboard flow: what a free user can reach, and where the upgrade paths sit.")

![Paid dashboard user flow, with the paid dashboard branching into calibration, highlights, Ultra Task, streaks, structured workouts, freestyle, Rep Tier progression, achievements and stats.](/field-notes/repdaily-how-we-built-an-app-in-103-days/05-paid-dashboard-flow.webp "Paid dashboard flow: structured workouts, Rep Tier progression and the routes through the paid experience.")

## How V1 actually hangs together

Every part of V1 maps back to the habit loop:

1. **Entry and access:** Fast launch, clear intro of what the app does, email or social signup, plus verification and PIN or biometric security. Get people in quickly with minimal friction.
2. **Calibration (the make-or-break moment):** Camera setup, capturing top and bottom press-up positions, with a clear success or retry loop. If calibration feels clunky, the whole product fails.
3. **Plans and access:** A clear free versus paid split and a straightforward upgrade path.
4. **Momentum system:** Streak tracking, time-away prompts, "you're slipping" nudges and quick two-minute recovery sessions so a missed day doesn't turn into a quit week.
5. **Dashboard (the control centre):** Built around two distinct states, one for a day-one user starting from zero and another for a returning user. It shows progression (stage and points), the next workout, an activity timeline and direct entry into a session.
6. **Freestyle (core free feature):** Open a session, count live reps, stop whenever you want. Easy to start, and every rep feeds the rest of the system.
7. **Structured workouts (paid):** Tier-based progression, RepPoints and performance scoring that weighs completion quality, tempo tracking and volume bonuses.

![Figma board overview of the RepDaily app, with every flow laid out in rows under red section labels, including startup, create account, login, calibration, subscription, dashboard, freestyle, workouts, streaks and achievements, beside a colour palette.](/field-notes/repdaily-how-we-built-an-app-in-103-days/06-figma-board-overview.webp "Figma board overview: every flow and screen laid out as the product came together.")

![Sixteen RepDaily app screens in two rows, including the dashboard, results you can expect, a reminder, 10K PowerPath progression, workouts, the set 12 rep counter, day streak, workout summary, top position calibration, subscription, create account, settings, freestyle, splash, plan selection and freestyle summary.](/field-notes/repdaily-how-we-built-an-app-in-103-days/07-screen-grid-16.webp "App screens: onboarding, calibration, dashboard, workouts, freestyle, summaries, plans and settings.")

![3D render of a phone showing the RepTier Progression screen, with 23/100 RepPoints, a January calendar of workout days and the current workout breakdown, resting on gym equipment against a green swirl background.](/field-notes/repdaily-how-we-built-an-app-in-103-days/08-reptier-phone-render.webp "RepTier Progression: tier-based workouts, RepPoints and the monthly training calendar.")

## Designing a brand people actually notice

Fitness apps love safe dark grey and polite blue. We went bold early with a sharp lime green, backed by dark olive, soft cream tones and muted supporting greens.

Yes, it's very green. That's the point. If someone glances at it and says, "It's a bit green", good. They noticed.

We paired that palette with motion-led textures (curves and grooves), high-contrast UI and punchy, pared-back typography. Imagery splits into two clear states: day-one users starting from zero, and people in motion putting in real effort. A lime overlay ties the whole visual system together.

![Lime marketing banner with the RepDaily logo, the headline Push-Ups. Done Daily. Track every rep automatically., a Begin today button and Google Play and App Store badges, beside two phones showing the dashboard highlights and the set 12 rep counter.](/field-notes/repdaily-how-we-built-an-app-in-103-days/09-marketing-banner.webp "Marketing banner: the lime brand, the daily promise and the store launch.")

## Using AI for visual control

I used AI across early social posts, campaign visuals and feature storytelling, putting proper time into prompt engineering for brand tone, consistent lighting and camera angles. That gave us usable, on-brand marketing assets on demand without the look drifting from post to post.

![Grid of 18 lime social campaign tiles in three rows, mixing push-up photography with phone mockups and short taglines such as Show up. Push up., Day by day. and Train your way.](/field-notes/repdaily-how-we-built-an-app-in-103-days/10-social-campaign-grid.webp "Social campaign grid: on-brand posts built from push-up photography, app screens and short taglines.")

## What I'd take into the next build

Shipping a consumer app in 103 days with two people comes down to putting the thinking in the right order.

Designing the habit loop before the feature list kept scope sharp. Treating camera calibration as the product's single point of failure meant it got proper attention early. And mapping the full app lifespan, including separate day-one and returning-user dashboard states, stopped the interface from feeling empty on day one or cluttered a month in.

![RepDaily website hero reading Smarter push-up training, with three phones showing the rep counter, dashboard highlights and workout summary, above the How RepDaily works section with three steps and download buttons.](/field-notes/repdaily-how-we-built-an-app-in-103-days/11-landing-hero-how-it-works.webp "Website: the Smarter push-up training hero and the How RepDaily works section.")

![Tall RepDaily landing page section with the Show up. Push up. hero over two people doing press-ups, a six-card Features that keep you moving grid, six angled phone screens, and the Ultra Tasks section with a phone and feature cards.](/field-notes/repdaily-how-we-built-an-app-in-103-days/12-landing-long-scroll.webp "Landing page: Show up. Push up., the features grid, app screens and Ultra Tasks.")

> NOTE: Update (December 2026): RepDaily is now live on the App Store and Google Play, with {{REPDAILY_USERS}}.
