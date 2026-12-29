import type { Metadata } from "next";
import { CapabilityIconsLab } from "@/components/capability-icons/CapabilityIconsLab";
import { typeIntro, typeKickerLg, typePageTitle } from "@/lib/typography";

const TITLE = "Capability icons lab";
const DESCRIPTION = "Private review of motion options for the Core Capabilities icons.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: null },
  robots: { index: false, follow: false },
  // Do not inherit the homepage og:url from the root layout.
  openGraph: { title: TITLE, description: DESCRIPTION, locale: "en_GB" },
};

export default function CapabilityIconsLabPage() {
  return (
    <>
      <section className="hero-canvas pt-[72px] md:pt-[88px]">
        <div className="mx-auto w-full max-w-[1440px] px-5 py-12 sm:px-8 lg:px-[50px]">
          <p className={typeKickerLg}>Core Capabilities</p>
          <h1 className={typePageTitle}>Icon motion review</h1>
          <p className={`mt-6 max-w-[60ch] ${typeIntro}`}>
            Two options remain. B1 is the playful waveform from round two. D redraws all four icons in
            the line art of the home page cards: parts drift out of order, a small core laps the
            orbit and puts each one back, then it comes home to the hub. Hover a D icon to draw it
            inwards, as on the cards.
          </p>
        </div>
      </section>
      <CapabilityIconsLab />
    </>
  );
}
