"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useMemo, useSyncExternalStore } from "react";
import { ProjectCard } from "@/components/ProjectCard";
import { ScrollFocal } from "@/components/ScrollFocal";
import { focusRingCream } from "@/components/field-notes/FieldNoteShared";
import type { Project } from "@/lib/content/types";

const COUNT = 2;

function pickRandom(projects: Project[], count: number) {
  const pool = [...projects];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

const subscribe = () => () => {};
const getClientFlag = () => true;
const getServerFlag = () => false;

/**
 * Two random Selected Works cards. Server render and hydration use the first
 * two projects; once hydrated, the client snapshot switches to a random
 * distinct pair (picked once per mount), so there is no hydration mismatch.
 */
export function FieldNotesMoreWork({ projects }: { projects: Project[] }) {
  const hydrated = useSyncExternalStore(subscribe, getClientFlag, getServerFlag);
  const randomPair = useMemo(() => pickRandom(projects, COUNT), [projects]);
  const picked = hydrated ? randomPair : projects.slice(0, COUNT);

  return (
    <section
      aria-labelledby="field-notes-closing-title"
      data-field-notes-more-work
      className="flex flex-col gap-8 md:gap-10"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2
          id="field-notes-closing-title"
          className="font-display text-[28px] font-bold uppercase leading-9 tracking-[-0.01em] text-text-dark md:text-[36px] md:leading-[1.1]"
        >
          More of the work
        </h2>
        <Link
          href="/#works"
          data-ui-sound=""
          className={`inline-flex items-center gap-1.5 rounded-[4px] font-sans text-sm font-bold uppercase leading-5 tracking-[0.04em] text-text-dark underline-offset-4 hover:underline ${focusRingCream}`}
        >
          View all works
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {picked.map((project) => (
          <ScrollFocal key={project.slug} className="h-full [&>article]:h-full">
            <ProjectCard project={project} />
          </ScrollFocal>
        ))}
      </div>
    </section>
  );
}
