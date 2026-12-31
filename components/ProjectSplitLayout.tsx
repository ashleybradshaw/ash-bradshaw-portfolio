import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { ExternalProjectCta } from "@/components/Buttons";
import { MaskedTitle } from "@/components/MaskedTitle";
import { ScrollFocal } from "@/components/ScrollFocal";
import { ScrollWordReveal } from "@/components/ScrollWordReveal";
import { SplitMediaFrame } from "@/components/SplitMediaFrame";
import { SplitPagerGate } from "@/components/SplitPagerGate";
import { SplitPagerRail } from "@/components/SplitPagerRail";
import { SplitSectionPagination } from "@/components/SplitSectionPagination";
import { SplitStickyCopy } from "@/components/SplitStickyCopy";
import { TextSeparator } from "@/components/TextSeparator";
import type { Project, ProjectGalleryItem, ProjectSection } from "@/lib/content/types";
import { typeDeck, typeReading } from "@/lib/typography";

const typeProjectBody = typeReading;

function renderProjectInline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|==[^=]+==|\[[^\]]+\]\([^)]+\))/g).filter(Boolean);
  return parts.map((part, index) => {
    const link = /^\[([^\]]+)\]\((\/[^)]+)\)$/.exec(part);
    if (link) {
      return (
        <Link
          key={index}
          href={link[2]}
          data-ui-sound=""
          className="underline underline-offset-4"
        >
          {link[1]}
        </Link>
      );
    }
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={index} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("==") && part.endsWith("==") && part.length > 4) {
      return (
        <span key={index} className="font-semibold text-text-dark">
          {part.slice(2, -2)}
        </span>
      );
    }
    return <Fragment key={index}>{part}</Fragment>;
  });
}

function mediaForSection(project: Project, section: ProjectSection) {
  const bySrc = new Map(project.images.map((item) => [item.src, item]));
  return (section.media ?? [])
    .map((src) => bySrc.get(src))
    .filter((item): item is ProjectGalleryItem => Boolean(item));
}

/** Phone placement: paired stills share a row even when a clip sits between them. */
function mobilePlacement(items: ProjectGalleryItem[]) {
  const placement = items.map(() => ({
    row: 0,
    slot: "full" as "full" | "start" | "end",
  }));
  let row = 1;

  for (let index = 0; index < items.length; index += 1) {
    if (placement[index].row) {
      continue;
    }
    const pair = items[index].mobilePair;
    const partner = pair
      ? items.findIndex(
          (item, itemIndex) => itemIndex > index && item.mobilePair === pair,
        )
      : -1;

    if (partner > index) {
      placement[index] = { row, slot: "start" };
      placement[partner] = { row, slot: "end" };
      row += 1;
      for (let between = index + 1; between < partner; between += 1) {
        if (!placement[between].row) {
          placement[between] = { row, slot: "full" };
          row += 1;
        }
      }
      continue;
    }

    placement[index] = { row, slot: "full" };
    row += 1;
  }

  return placement;
}

function SectionCopy({
  project,
  section,
  sectionIndex,
}: {
  project: Project;
  section: ProjectSection;
  sectionIndex: number;
}) {
  const links =
    sectionIndex === 0 && project.links.length > 0 ? (
      <div className="mt-2 flex flex-wrap items-center gap-3">
        {project.links.map((link, linkIndex) => (
          <Fragment key={link.href}>
            {linkIndex > 0 ? <TextSeparator /> : null}
            <ExternalProjectCta href={link.href}>{link.label}</ExternalProjectCta>
          </Fragment>
        ))}
      </div>
    ) : null;

  const body: ReactNode =
    section.kind === "list" ? (
      <ul
        className={`flex list-disc flex-col gap-4 pl-6 marker:text-[var(--hero-on-cream)] ${typeProjectBody}`}
      >
        {section.blocks.map((item, index) => (
          <li key={`${section.id}-${index}`} className="pl-1">
            {renderProjectInline(item)}
          </li>
        ))}
      </ul>
    ) : (
      <div className="split-section-body flex flex-col">
        {section.blocks.map((paragraph, index) => (
          <ScrollWordReveal
            key={`${section.id}-${index}`}
            text={paragraph}
            className={typeProjectBody}
          />
        ))}
      </div>
    );

  if (sectionIndex === 0 && section.kind !== "list" && section.blocks.length > 0) {
    return (
      <>
        <ScrollFocal className="flex flex-col gap-6" shift={false} exitFade={false}>
          <MaskedTitle
            as="h2"
            id={`${section.id}-title`}
            className={typeDeck}
            text={section.title}
          />
        </ScrollFocal>
        <div className="split-section-body flex flex-col">
          <ScrollWordReveal
            text={section.blocks[0]}
            className={typeProjectBody}
          />
          <ScrollFocal className="flex flex-col gap-6" shift={false} exitFade={false}>
            {section.blocks.length > 1 ? (
              <div className="split-section-body flex flex-col">
                {section.blocks.slice(1).map((paragraph, index) => (
                  <ScrollWordReveal
                    key={`${section.id}-${index + 1}`}
                    text={paragraph}
                    className={typeProjectBody}
                  />
                ))}
              </div>
            ) : null}
            {section.items && section.items.length > 0 ? (
              <ul
                className={`flex list-disc flex-col gap-4 pl-6 marker:text-[var(--hero-on-cream)] ${typeProjectBody}`}
              >
                {section.items.map((item, index) => (
                  <li key={`${section.id}-item-${index}`} className="pl-1">
                    {renderProjectInline(item)}
                  </li>
                ))}
              </ul>
            ) : null}
            {links}
          </ScrollFocal>
        </div>
      </>
    );
  }

  return (
    <ScrollFocal className="flex flex-col gap-6" shift={false} exitFade={false}>
      <MaskedTitle
        as="h2"
        id={`${section.id}-title`}
        className={typeDeck}
        text={section.title}
      />
      {body}
      {section.items && section.items.length > 0 ? (
        <ul
          className={`flex list-disc flex-col gap-4 pl-6 marker:text-[var(--hero-on-cream)] ${typeProjectBody}`}
        >
          {section.items.map((item, index) => (
            <li key={`${section.id}-item-${index}`} className="pl-1">
              {renderProjectInline(item)}
            </li>
          ))}
        </ul>
      ) : null}
      {links}
    </ScrollFocal>
  );
}

export function ProjectSplitLayout({ project }: { project: Project }) {
  const paginationSections = project.sections.map((item) => ({
    id: item.id,
    title: item.title,
  }));

  return (
    <div
      className="split-case"
      data-case-layout="split"
    >
      <SplitPagerGate mode="desktop">
        <SplitPagerRail sections={paginationSections} />
      </SplitPagerGate>
      {project.sections.map((section, sectionIndex) => {
        const media = mediaForSection(project, section);
        const placement = mobilePlacement(media);
        const sizes =
          "(min-width: 1280px) 620px, (min-width: 768px) 42vw, 100vw";

        return (
          <section
            key={section.id}
            id={section.id}
            className="split-row"
            aria-labelledby={`${section.id}-title`}
            data-split-section={section.id}
          >
            <span className="sr-only">
              {`Section ${sectionIndex + 1} of ${project.sections.length}`}
            </span>
            <SplitStickyCopy sectionId={section.id}>
              <SplitPagerGate mode="mobile">
                <SplitSectionPagination
                  sections={paginationSections}
                  hostIndex={sectionIndex}
                  mode="static"
                />
              </SplitPagerGate>
              <SectionCopy
                project={project}
                section={section}
                sectionIndex={sectionIndex}
              />
            </SplitStickyCopy>
            <div
              className="split-media"
              data-split-media-group={section.id}
            >
              {media.map((item, index) => (
                <SplitMediaFrame
                  key={item.src}
                  item={item}
                  title={project.title}
                  sizes={sizes}
                  pairSlot={placement[index]?.slot}
                  pairRow={placement[index]?.row}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
