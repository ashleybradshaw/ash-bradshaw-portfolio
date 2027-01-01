import { Fragment, type ReactNode } from "react";
import { ExternalProjectCta } from "@/components/Buttons";
import { MaskedTitle } from "@/components/MaskedTitle";
import { NavTrail } from "@/components/nav/NavTrail";
import { SplitMediaFrame } from "@/components/SplitMediaFrame";
import { SplitPagerGate } from "@/components/SplitPagerGate";
import { SplitPagerRail } from "@/components/SplitPagerRail";
import { SplitStickyCopy } from "@/components/SplitStickyCopy";
import { TextSeparator } from "@/components/TextSeparator";
import type { Project, ProjectGalleryItem, ProjectSection } from "@/lib/content/types";
import { renderProjectInline } from "@/lib/projectInline";
import {
  SPLIT_BOTTOM_CLEARANCE,
  SPLIT_NAV_CLEARANCE,
} from "@/lib/splitLayout";
import { typeDeck, typeReading } from "@/lib/typography";

const typeProjectBody = typeReading;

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
          <p key={`${section.id}-${index}`} className={typeProjectBody}>
            {renderProjectInline(paragraph)}
          </p>
        ))}
      </div>
    );

  return (
    <div className="flex flex-col gap-6">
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
    </div>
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
      id="split-case-body"
      data-case-layout="split"
      style={{
        ["--split-nav-clearance" as string]: `${SPLIT_NAV_CLEARANCE}px`,
        ["--split-bottom-clearance" as string]: `${SPLIT_BOTTOM_CLEARANCE}px`,
      }}
    >
      <NavTrail
        parentHref="/works"
        parentLabel="Works"
        current={project.title}
        progressId="split-case-body"
        variant="split"
      />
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
              <SectionCopy
                project={project}
                section={section}
                sectionIndex={sectionIndex}
              />
            </SplitStickyCopy>
            <div className="split-media" data-split-media-group={section.id}>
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
