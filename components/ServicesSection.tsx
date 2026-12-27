import Image from "next/image";
import { CrosshairRail } from "@/components/CrosshairRail";
import { ScrollFocal } from "@/components/ScrollFocal";
import { SectionHeader } from "@/components/SectionHeader";
import { getServices } from "@/lib/content";
import { typeDeck, typeBodyFlush } from "@/lib/typography";

export function ServicesSection() {
  const services = getServices();

  return (
    <section
      id="services"
      aria-labelledby="capabilities-title"
      className="relative -mt-px m-0 bg-cream-1 text-text-dark"
    >
      <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-[50px]">
        <SectionHeader
          titleId="capabilities-title"
          subtitle={services.subtitle}
          title={services.title}
          maskedTitle
        />

        {/*
          Mobile: stacked strips with CrosshairRail.
          Tablet (md to xl): intentional 2×2 cards with hairline gaps.
          Desktop (xl+): restore the full-width 3-column strip rhythm.
        */}
        <div className="grid grid-cols-1 md:grid-cols-2 md:gap-px md:bg-cream-3 xl:grid-cols-1 xl:gap-0 xl:bg-transparent">
          {services.items.map((item, index) => (
            <div key={item.number} className="min-w-0 bg-cream-1">
              {index > 0 ? (
                <CrosshairRail className="md:hidden xl:flex" />
              ) : null}
              <ScrollFocal className="h-full">
                <article className="grid h-full grid-cols-1 items-start gap-6 py-8 md:gap-5 md:px-5 md:py-8 lg:px-6 xl:grid-cols-[minmax(0,463px)_minmax(0,322px)_minmax(0,428px)] xl:items-center xl:gap-[46px] xl:px-0 xl:py-10 xl:min-h-[209px]">
                  <div className="flex flex-col justify-center">
                    <p className="font-sans text-base font-bold leading-6 tracking-[-0.01em]">
                      {item.number}
                    </p>
                    <h3 className={`${typeDeck} text-balance`}>{item.title}</h3>
                    <p className="font-sans text-base font-bold leading-6 tracking-[-0.01em] text-pretty">
                      {item.subtitle}
                    </p>
                  </div>
                  <p className={typeBodyFlush}>{item.body}</p>
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-sm xl:aspect-auto xl:h-[209px]">
                    <Image
                      src={item.image}
                      alt={item.imageAlt}
                      fill
                      className="object-cover object-center"
                      sizes="(min-width: 1280px) 428px, (min-width: 768px) 50vw, 100vw"
                    />
                  </div>
                </article>
              </ScrollFocal>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
