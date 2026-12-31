---
slug: repdaily
order: 2
featured: true
heroAlt: "A phone showing the RepDaily dashboard with a Reptier Progression card and weekly stats, resting on a black dumbbell against a lime background"
client: TODO Engineering
year: 2026
role: Product Design & Front End
service: App, Web & AI Workflow
title: REPDAILY
seoTitle: "RepDaily App & AI Workflow Case Study | Ashley Bradshaw"
metaDescription: Two people, 103 days from concept to a shipped iOS and Android app. Product design, coded prototype handover and AI workflow for RepDaily.
hookSummary: |
  Camera-based press-up tracker built with my Build Partner. Live on iOS and Android, {{REPDAILY_USERS}}.
headerSubtitle: |
  Two people, 103 days from concept to a shipped app. RepDaily counts press-ups on-device using your front camera.
heroImage: /projects/repdaily/hero-1.webp
layout: split
sectionMedia:
  the-product-challenge:
    - /projects/repdaily/slide-8.webp
    - /projects/repdaily/slide-4.webp
  ux-strategy-and-product-thinking:
    - /projects/repdaily/slide-1.webp
    - /projects/repdaily/slide-5.webp
    - /projects/repdaily/slide-6.webp
  design-engineering-and-handover:
    - /projects/repdaily/slide-2.webp
    - /projects/repdaily/slide-7.webp
    - /projects/repdaily/slide-10.webp
  the-hard-part:
    - /projects/repdaily/slide-3.webp
  impact-and-status:
    - /projects/repdaily/slide-9.webp
images:
  - src: /projects/repdaily/slide-1.webp
    alt: "Hand-drawn RepDaily wireframes covering onboarding, dashboard, workout, gamification and system thinking."
  - src: /projects/repdaily/slide-2.webp
    alt: "Full RepDaily UI kit of dark screens for account, workout, dashboard, calibration and achievements."
  - src: /projects/repdaily/slide-3.webp
    alt: "RepDaily system flow diagrams for the workout loop, progression, edge cases and training modes."
  - src: /projects/repdaily/slide-4.webp
    alt: "RepDaily onboarding screens on a dark olive ground, from splash through profile setup."
  - src: /projects/repdaily/slide-5.webp
    alt: "RepDaily dashboard widgets for totals, progression, streaks, highlights and the weekly plan."
  - src: /projects/repdaily/slide-6.webp
    alt: "RepDaily workout screens for strength test, rest, summary, challenges, camera tracking and trophy."
  - src: /projects/repdaily/slide-7.webp
    alt: "RepDaily AI prompt boards and generated press-up photography used in the design workflow."
  - src: /projects/repdaily/slide-8.webp
    alt: "Lifestyle photos of people doing press-ups with a phone on the floor for camera tracking."
  - src: /projects/repdaily/slide-9.webp
    alt: "Lime RepDaily campaign tiles with App Store and Google Play badges and Day One messaging."
  - src: /projects/repdaily/slide-10.webp
    alt: "RepDaily website hero on lime, with three phones showing workout, dashboard and PushPass screens."
links:
  - label: View Live Website
    href: https://repdaily.app
relatedFieldNote: repdaily-how-we-built-an-app-in-103-days
---

## THE PRODUCT CHALLENGE

Tracking press-ups with a front camera is a novelty on its own. People try it twice, grin at the screen and forget the app exists.

The real brief was retention: getting users to come back tomorrow.

Alongside that, the camera had to work reliably on the floor across different rooms, lighting conditions and phone types, without draining battery or making setup feel awkward.

RepDaily was also a live proof of concept for me and my Build Partner. We wanted to test whether two people could take an idea from scratch using modern AI tools, design it properly, build it and ship it to both app stores.

## UX STRATEGY & PRODUCT THINKING

Before opening polished UI files, I mapped six functional flows: onboarding, the core workout loop, free and paid dashboards, the full feature ecosystem, app lifespan and a 7 to 10 month expansion map.

That answered drop-off and return-loop questions before we wrote production code.

- **Testing out calibration:** Early user testing surfaced real-world edge cases across body shapes, arm lengths, dim lighting, battery drain and low-power settings. Blurring the video feed to run on a lower-pixel stream cut battery load, and once the model handled those variables reliably, we **removed calibration from onboarding altogether**. It moved to a quiet default with a troubleshooting fallback in settings.
- **Designing the habit loop:** Every screen serves one loop (open app, do workout, get feedback, see progress, come back), with separate dashboard states for day-one and returning users, streak tracking and two-minute recovery sessions after missed days.
- **Balancing Free and Pro:** We treated RepDaily as a live sandbox for split-tier design without a hard paywall. Freestyle counting stayed free and rewarding, while Pro unlocked structured tier progression, RepPoints and tempo-weighted scoring.

## DESIGN ENGINEERING & HANDOVER

Our split stayed clean. I owned full end-to-end app design across iOS and Android (including edge and error states), a **working coded demo of the app with a full PRD and GitHub repository** for handover, plus the entire web and launch footprint: site front end, SEO, Lighthouse, metadata, welcome and service email flows, social assets and Product Hunt.

My Build Partner handled native App Store and Google Play submissions, security and pen testing, and server and database architecture.

I ran beta releases and user testing, feeding findings straight back into MVP and V1.5 roadmaps.

## THE HARD PART

Working as a two-person team was smooth, so the real constraint was bandwidth. Juggling life alongside a two-person build meant tackling one thing at a time and cutting scope hard to ship V1 fast.

Most product work is 90% preparation and 10% shipping.

With two of us moving at pace, we did not have that luxury: we had to **plan, design, build, test and edit on the run**, adding deeper features across later releases once the app was live.

## IMPACT & STATUS

- **Velocity:** ==103 days== from first concept to a fully designed V1.
- **Architecture:** ==40+ screens== across iOS and Android, backed by a coded design system and shared tokens.
- **Live learning:** Live on the App Store and Google Play, giving us a real user base for ongoing testing, feedback loops and brand iteration.
- **Foundation:** Built to expand across V1.5 and beyond without a rebuild.
