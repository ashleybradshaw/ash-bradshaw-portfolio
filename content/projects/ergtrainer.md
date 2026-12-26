---
slug: ergtrainer
order: 8
featured: false
heroAlt: "Indoor cyclist training in a dark studio lit by Giro d'Italia pink rim light behind a tablet stand."
client: TODO Engineering
year: 2026
role: Product Design & Front End
service: App, Web & Prototyping
title: ERGTRAINER
seoTitle: "ErgTrainer | Tablet-First Cycling App | Ashley Bradshaw"
metaDescription: "ErgTrainer is a tablet-first indoor cycling ERG app and launch site built under TODO Engineering. Pick a workout and ERG holds the watts. Live demo."
hookSummary: "Pick a workout. ERG holds the watts. Tablet-first indoor cycling app and launch site built under TODO Engineering."
headerSubtitle: "Pick a workout. ERG holds the watts. Tablet-first indoor cycling app and launch site built under TODO Engineering."
heroImage: /images/works/ergtrainer/hero.webp
heroVideo: /images/works/ergtrainer/hero.mp4
images:
  - /images/works/ergtrainer/01.webp
  - /images/works/ergtrainer/02.webp
  - /images/works/ergtrainer/03.webp
  - /images/works/ergtrainer/04.webp
  - /images/works/ergtrainer/05.webp
  - /images/works/ergtrainer/06.webp
  - /images/works/ergtrainer/07.webp
  - /images/works/ergtrainer/08.webp
links:
  - label: Preview the website
    href: https://ergtrainer-web.vercel.app
  - label: Try the demo app
    href: https://ergtrainer-frontend.vercel.app/auth/welcome
relatedFieldNote: ergtrainer-part-one
---

## 01. THE GAP

Indoor cycling hardware is a serious commitment. You pull the rear wheel off your road bike, drop it onto a trainer for the winter months and pair it to an app that controls resistance. Right now the market splits cleanly in two: four or five feature-heavy platforms charging a steep premium, and basic default apps bundled with cheaper trainers. ErgTrainer sits in the middle, bringing a high-end product feel to everyday enthusiasts without the bloat or the price tag.

## 02. FROM 30% DEMO TO FULL ECOSYSTEM

I am not a cyclist. My Build Partner is, and as an engineer he proved he could connect straight to the hardware and pull live trainer data into a rough 20 to 30% working demo. Rather than patching over it for months, we rebuilt from the ground up with clear data hierarchy and zero jargon. I took the product from that early proof to a full ecosystem: brand identity, tablet-first app and a companion Next.js launch website.

## 03. NEW GROUND FOR THE TEAM

ErgTrainer was the first project where we built a full web service alongside the app. The launch site includes six-box code sign-up and sign-in, pricing and checkout flows (Monthly at £5.99 with a Free option nested inside, or Early Rider at £49.99 a year with no auto-renewal and no dark-pattern free trial) and a light MVP account area for settings and feedback. Inside the app, the full loop covers zero-scroll onboarding, 13 place-named European climb workouts, a 12-setup plan builder, high-contrast ERG riding, TCX export and 8-week **LOAD** stats.

## 04. MOCK-FIRST PROOF

To test every empty, partial and full screen before backend services were wired up, the frontend runs on **three seeded demo riders** (`NEW`, `WEEK ONE` and `ESTABLISHED` with eight weeks of rides, zone heatmaps, PRs and an FTP bump) plus a simulated FTMS trainer. Anyone can click through the full app and companion site today.

## 05. CURRENT STATUS

Built across **594 commits** (411 on the Expo / React Native Web app, 183 on the Next.js site). The UI is frontend-complete on simulated devices and parked for backend handoff to my Build Partner (live Bluetooth hardware connection, auth, subscriptions, local storage, FIT export and native audio) alongside three recorded feature clips. Launching tablet-first on iOS and Android, with standalone mobile following next.
