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
            Two directions for each icon. Option A is a mechanism, where one part drives the next.
            Option B is a transformation, from complex to simple and back. B1 and B2 take the
            chosen B further: B1 is playful, B2 is quiet and layered. C1 and C2 redraw B as technical
            illustration: C1 is a blueprint, C2 is an instrument. Hover an icon to wind it a little
            faster.
          </p>
        </div>
      </section>
      <CapabilityIconsLab />
    </>
  );
}
