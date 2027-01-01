import type { Metadata, Viewport } from "next";
import { Palanquin_Dark, Plus_Jakarta_Sans } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { AvailabilityProvider } from "@/components/AvailabilityModal";
import { ConsoleGreeting } from "@/components/ConsoleGreeting";
import { Footer } from "@/components/Footer";
import {
  HeroTokensProvider,
  SPRAY_RESTORE_SCRIPT,
} from "@/components/HeroTokensProvider";
import { HomeIntroRuntime } from "@/components/HomeIntroRuntime";
import { JsonLd } from "@/components/JsonLd";
import { Nav } from "@/components/Nav";
import { NavTrailProvider } from "@/components/nav/NavTrail";
import { SmoothScroll } from "@/components/SmoothScroll";
import { UiSoundProvider } from "@/components/UiSoundProvider";
import { getNav } from "@/lib/content";
import { HOME_INTRO_SCRIPT } from "@/lib/homeIntro";
import { NAV_TONE_SCRIPT } from "@/lib/navTone";
import { HOME_TITLE, SITE_NAME, SITE_URL } from "@/lib/site";
import { buildSiteGraph } from "@/lib/structuredData";
import "./globals.css";

const palanquinDark = Palanquin_Dark({
  subsets: ["latin"],
  weight: ["700"],
  variable: "--font-palanquin-dark",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: HOME_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "Senior Product Designer and Design Engineer in Manchester. Over 11 years owning design end to end, from discovery to working code.",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: SITE_NAME,
    locale: "en_GB",
  },
  twitter: { card: "summary_large_image" },
  authors: [{ name: SITE_NAME }],
  verification: {
    google: "8txJZflvvG6xWCBHpgXBkijL1y6mxRtya5mCB16swTg",
  },
};

export const viewport: Viewport = {
  themeColor: "#FFF9E6",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const nav = getNav();

  return (
    <html
      lang="en-GB"
      className={`${palanquinDark.variable} ${plusJakartaSans.variable} h-full antialiased`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: HOME_INTRO_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col bg-cream-1 font-sans text-text-dark">
        <link rel="author" href="/humans.txt" />
        <script dangerouslySetInnerHTML={{ __html: SPRAY_RESTORE_SCRIPT }} />
        <HomeIntroRuntime />
        <ConsoleGreeting />
        <JsonLd data={buildSiteGraph()} />
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <HeroTokensProvider>
          <SmoothScroll />
          <UiSoundProvider />
          <AvailabilityProvider>
            <NavTrailProvider>
            <Nav
              primary={nav.primary}
              secondary={nav.secondary}
              sprayLabel={nav.sprayLabel}
            />
            <main
              id="main-content"
              tabIndex={-1}
              className="flex min-w-0 flex-1 flex-col bg-inherit focus:outline-none"
            >
              {children}
            </main>
            {/* Inline, so the nav intro never waits for hydration. After main, so
                the parser cannot pause here and paint the nav before the hero. */}
            <script dangerouslySetInnerHTML={{ __html: NAV_TONE_SCRIPT }} />
            <Footer />
            </NavTrailProvider>
          </AvailabilityProvider>
        </HeroTokensProvider>
        <Analytics />
      </body>
    </html>
  );
}
