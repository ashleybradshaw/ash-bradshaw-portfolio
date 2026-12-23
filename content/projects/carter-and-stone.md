---
slug: carter-and-stone
order: 7
featured: false
heroAlt: "Black panther portrait with soft studio light behind a white CARTER and STONE wordmark on a drifting monochrome aurora"
client: TODO Engineering
year: 2026
role: Product Design & Front End
service: E-Commerce, Brand & Code
title: CARTER & STONE
seoTitle: "Carter & Stone E-Commerce UX Case Study | Ashley Bradshaw"
metaDescription: "A zero-clutter fine jewellery concept store built around an Infinite Wall and a \"sell at checkout\" flow. Designed in pen.dev and coded in Next.js."
hookSummary: "Live fine jewellery concept store built around an Infinite Wall and \"sell at checkout\" UX, from pen.dev to Next.js."
headerSubtitle: "A zero-clutter fine jewellery concept store. Built around an Infinite Wall, a \"sell at checkout\" flow and tactile coded craft."
heroImage: /images/works/carter-and-stone/hero.webp
heroEffect: carter-stone-aurora
objectPosition: "50% 54.05%"
images:
  - /images/works/carter-and-stone/01-infinite-wall-lofi.webp
  - /images/works/carter-and-stone/02-infinite-wall-hifi.webp
  - /images/works/carter-and-stone/03-infinite-wall-box-focus.webp
  - /images/works/carter-and-stone/04-mobile-wall-lofi-hifi.webp
  - /images/works/carter-and-stone/05-focus-mode-lofi.webp
  - /images/works/carter-and-stone/06-focus-mode-hifi.webp
  - /images/works/carter-and-stone/07-quick-buy-lofi.webp
  - /images/works/carter-and-stone/08-quick-buy-hifi.webp
  - /images/works/carter-and-stone/09-catalogue-lofi.webp
  - /images/works/carter-and-stone/10-catalogue-hifi.webp
  - /images/works/carter-and-stone/11-catalogue-lofi-hifi.webp
  - /images/works/carter-and-stone/12-social-campaign-01.webp
  - /images/works/carter-and-stone/13-social-campaign-02.webp
links:
  - label: View Live Demo
    href: https://cs-demo-795d73dc-58bd.vercel.app
relatedFieldNote: carter-and-stone-pushing-fine-jewellery-closer-to-checkout
---

## THE PRODUCT CHALLENGE

Most jewellery e-commerce sites look like the same template, even when they are hand-built. They show off the brand, push mailing lists and stack banners, yet make buying feel slow.

Social already does the heavy lifting. By the time someone taps through from TikTok, Instagram, Reddit or an editorial feature, they often have a piece in mind. Think of a physical shop queue where products sit right beside the till. I call it a **sell at checkout** system: strip the distractions and let the website focus on closing the sale cleanly.

The original client brief dropped out late in 2026, so I stripped every real client detail and reworked the build into a live concept showcase under TODO Engineering. No fake sales claims, no static Figma mockups: a real storefront you can click through.

## THE "SELL AT CHECKOUT" UX

Researching existing stores showed the same pattern every time. Once you fight past the homepage, you always land on the product wall. So I made ==the Infinite Wall the homepage, and the start of the checkout.==

**Compact, self-contained blocks:** Each tile packs the piece, name, price, metal option and lifestyle photography into one tight card so shoppers can scan a lot of stock at once. Every visit shuffles gold, silver and rose metals, seeding 30% to 40% of the grid with editorial lifestyle shots spaced with no adjacent duplicates, alongside subtle one-at-a-time ambient flips.

**Wall Focus for minimal taps:** Tapping any piece opens Wall Focus, a fixed centre card over an offset scrolling lifestyle backdrop. Shoppers pick size or metal, add to bag or continue shopping without bouncing through a separate product page.

**Pace, restraint and price:** Card sizing, row density and a tight inventory stop people getting lost, while a **£ / ££ / £££ price filter** focuses on the one filter shoppers actually care about. A clean **Catalogue view** stays on hand for traditional browsing, and mobile keeps the same main stage with the wall running beneath it.

## BRAND WORLD & AI WORKFLOW

**Product-first monochrome:** A strict monochrome token system (#09090b to #fafafa, Archivo and IBM Plex Mono, crisp 4px corners) lets the white space do the work so the user manages their own eye and the metal takes the spotlight.

**The black panther:** The motif started from the word "category" and the cat inside it. The only cat that belongs in fine jewellery is a black panther: dark coat catching diamond light against a monochrome world.

**Honest AI iteration:** Early Google Flow tests defaulted to cheap figurine renders and stiff wildlife portraits until I reframed the prompts as a high-fashion studio shoot and finished the mood with live shader lighting. I took the product from lo-fi to hi-fi in pen.dev, generated 30 editorial lifestyle shots (896x1200 WebP, two per piece) and extended the look across monochrome editorial email templates and social assets.

## TACTILE CRAFT & DESIGN ENGINEERING

I coded the storefront in **Next.js 16, React 19, Tailwind CSS 4 and TypeScript**, moving straight from .pen files into working code with Cursor.

**Weighted scroll and live shaders:** I ported the tuned Lenis smooth-scroll physics from this site (duration: 1.05, exponential ease-out, gated on fine pointers and reduced-motion preferences) with nested scroll on the Wall stage and scroll-locked overlays. Inside the demo, the centre well plays a muted looping panther film with poster and reduced-motion fallbacks. On this page, the hero runs a live ogl WebGL aurora shader over the starlight panther plate.

**Custom details that carry the feel:** The value sits in the small tactile moments. Browse-to-bag flows stay fast, hover states stay crisp, and the bag's **two-tap trash can** (first tap arms in red, second tap removes) stops accidental deletes without throwing up a clunky modal. Vitest, Playwright and @axe-core/playwright accessibility checks back up the custom UI.

## WHAT IT PROVES

- **Format:** Live fine jewellery concept store built end to end in Next.js, React and TypeScript, hosted on Vercel (noindex, real client details removed).
- **Scope:** Lo-fi to hi-fi screens in pen.dev, 30 generated lifestyle assets, monochrome email templates, social campaign visuals and a working responsive front end.
- **Interactive proof:** Infinite Wall, Wall Focus quick-buy, £ / ££ / £££ price filtering, weighted scroll and tactile bag interactions you can test live.
- **Takeaway:** ==Proof that one designer working directly in code with AI tools can own visual direction, UX restraint and front-end craft without handing off a static deck.==
