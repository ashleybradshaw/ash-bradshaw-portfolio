---
slug: readygo
order: 3
featured: true
heroAlt: "A cyclist adjusting his bike shoe and a runner tying her laces in black kit, getting ready in a bright studio"
client: TODO Engineering
year: 2026
role: Product Design & Front End
service: App, Web & Prototyping
title: ReadyGo
seoTitle: "ReadyGo App & Prototyping Case Study | Ashley Bradshaw"
metaDescription: Pre-activity planner for runners and cyclists, built with my Build Partner. User testing, guest mode, coded Cursor demo and summer 2027 launch.
hookSummary: |
  Launching summer 2027. Pre-activity planner for runners and cyclists, built with my Build Partner and AI.
headerSubtitle: |
  Built for the ten minutes before a run or ride. ReadyGo replaces three planning apps with one fast check. Launching summer 2027.
heroImage: /projects/readygo/hero-1.webp
layout: split
sectionMedia:
  the-product-challenge:
    - /projects/readygo/slide-5.webp
    - /projects/readygo/slide-8.webp
  ux-strategy-and-what-testing-changed:
    - /projects/readygo/slide-3.webp
    - /projects/readygo/slide-6.webp
    - /projects/readygo/slide-4.webp
  design-engineering-and-workflow:
    - /projects/readygo/slide-1.webp
    - /projects/readygo/slide-2.webp
  the-hard-part:
    - /projects/readygo/slide-4.webp
  impact-and-status:
    - /projects/readygo/slide-7.webp
images:
  - src: /projects/readygo/slide-1.webp
    alt: "ReadyGo lo-fi onboarding wireframes for guest entry, signup and settings."
  - src: /projects/readygo/slide-2.webp
    alt: "ReadyGo lo-fi wireframes for the in-app journey, saved sessions and profile setup."
  - src: /projects/readygo/slide-3.webp
    alt: "ReadyGo app screens for guest mode, activity setup, route summary and turn-by-turn."
  - src: /projects/readygo/slide-4.webp
    alt: "ReadyGo screens for welcome, 7-day window, settings, session complete, profile and a connection error."
  - src: /projects/readygo/slide-5.webp
    alt: "ReadyGo brand collage with logo, getting-ready photography and app screens over a forest road."
  - src: /projects/readygo/slide-6.webp
    alt: "ReadyGo campaign board with the 7-day weather strip, AI planning line and cyclist photography."
  - src: /projects/readygo/slide-7.webp
    alt: "ReadyGo website hero with demo mode and getting-ready photography of a cyclist and a runner."
  - src: /projects/readygo/slide-8.webp
    alt: "ReadyGo product explainer covering weather, terrain, duration, distance and the 7-day window."
links:
  - label: Preview the website
    href: https://readygo-website.vercel.app/
  - label: Try the demo app
    href: https://readygo-frontend.vercel.app/
relatedFieldNote: readygo-not-a-coach-not-a-tracker
---

## The product challenge

Most fitness apps focus on the workout itself or the charts afterwards. ReadyGo is built for the ten minutes before you leave the house, when you check the weather, check the clock and decide where to head.

Looking at existing apps and user habits showed the same pattern everywhere: bloated platforms packed with settings on top of settings, while people only ever touch four or five core tools.

The brief was strict restraint. ReadyGo had to replace the two or three apps runners and cyclists already juggle, without becoming another heavy task on their list.

## UX strategy & what testing changed

Running a closed beta with real runners and cyclists sharpened the product quickly and stripped away everything it did not need.

- **Cutting our own AI layer:** Early versions included an AI recommendation engine. After reviewing it honestly, we asked a blunt question: if we take it away, will anyone miss it? The answer was no, so we dropped it to keep the experience fast and direct.
- **Designing for real riders:** Testing showed that city riders and suburban riders plan differently, and available time shifts constantly. That led to quick in-flow controls to extend or shorten a route on the go.
- **Guest mode first:** Testers valued being able to download the app, check conditions and head straight out without hitting an account wall, so guest mode became a core entry path.
- **Timing the launch:** Some users go out in any weather, yet testing made one thing clear: ReadyGo is an outdoor summer product. Extending closed beta to summer 2027 lines the launch up with the right season and gives us space to polish.

## Design engineering & workflow

As the second product built with my Build Partner, ReadyGo was a step up from RepDaily in front-end ownership. Alongside the website, welcome and service emails, social assets and planning, I **built the full end-to-end interactive demo in Cursor**.

Figma handled system structure and LLM-ready design tokens from day one, while prompt loops and code reviews let me move at the speed of thought.

Instead of stopping at static screens, I spent that speed on real craft details: **modals, sheets, navigation patterns and live app behaviours** tested directly in code, supported by a tight Adobe Firefly visual library focused on the getting-ready moment.

## The hard part

The weather API and the 7-day "window of opportunity" view (matching forecast conditions against a user's own preferences) came together cleanly.

The real challenge was **habit friction in a crowded market**.

When someone has a tight gap to run or ride, switching to a new app carries risk. If a screen glitches or gets a call wrong, they go straight back to their old three-app routine. Earning that trust is why we are using the extended beta to get the small details right before public launch.

## Impact & STATUS

- **Velocity:** Full screen design mapped and completed in ==2 days==.
- **Prototyping:** Interactive feature prototypes coded and ready for user testing in ==1.5 days==.
- **Status:** Stable build in extended closed beta with my Build Partner, launching ==summer 2027==.
