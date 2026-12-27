import Image from "next/image";
import { CrosshairRail } from "@/components/CrosshairRail";
import { ScrollFocal } from "@/components/ScrollFocal";
import { SectionHeader } from "@/components/SectionHeader";
import { getReferrals } from "@/lib/content";

const WRAPPED_QUOTE = /^["“‘'][\s\S]*["”’']$/;

/** Wrap the stored sentence-case quote once in quotation marks. */
function formatQuote(quote: string) {
  const trimmed = quote.trim();
  if (!trimmed) {
    return trimmed;
  }

  return WRAPPED_QUOTE.test(trimmed) ? trimmed : `“${trimmed}”`;
}

export function ReferralsSection() {
  const referrals = getReferrals();

  return (
    <section
      aria-labelledby="referrals-title"
      className="m-0 w-full bg-cream-1 text-text-dark"
    >
      <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-[50px]">
        <SectionHeader
          titleId="referrals-title"
          subtitle={referrals.subtitle}
          title={referrals.title}
          maskedTitle
        />

        {/* Three referrals: stack on mobile and tablet, then a 3-column desktop row. */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {referrals.items.map((item) => (
            <ScrollFocal
              key={item.name}
              className="h-full"
              entryEnd="start 78%"
            >
              <figure className="flex h-full flex-col justify-between gap-8 rounded-[4px] border border-cream-3/60 bg-cream-2/40 p-7 sm:p-8 lg:min-h-[240px]">
                <blockquote className="font-sans text-[17px] font-normal leading-[1.55] tracking-[-0.01em] text-pretty text-text-dark sm:text-[18px]">
                  {formatQuote(item.quote)}
                </blockquote>
                <figcaption className="mt-auto flex items-center gap-2.5">
                  <span className="relative size-10 shrink-0 overflow-hidden rounded-full">
                    <Image
                      src={item.avatar}
                      alt={`${item.name} portrait`}
                      fill
                      sizes="40px"
                      className="object-cover object-center"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-text-dark/10"
                    />
                  </span>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="font-sans text-[15px] font-bold leading-snug tracking-[-0.01em] text-text-dark">
                      {item.name}
                    </span>
                    <span className="font-sans text-[13px] font-normal leading-snug text-taupe-ink">
                      {item.role}
                    </span>
                  </span>
                </figcaption>
              </figure>
            </ScrollFocal>
          ))}
        </div>

        <CrosshairRail />
      </div>
    </section>
  );
}
