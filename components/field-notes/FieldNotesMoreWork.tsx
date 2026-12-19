"use client";

import { useSyncExternalStore } from "react";
import { ProjectCard } from "@/components/ProjectCard";
import { ScrollFocal } from "@/components/ScrollFocal";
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

// One random pair per projects array, chosen lazily on the client the first time
// the client snapshot is read. The server snapshot is null, so SSR stays deterministic.
const clientPairs = new WeakMap<Project[], Project[]>();

function subscribe() {
  return () => {};
}

function clientSnapshot(projects: Project[]) {
  let pair = clientPairs.get(projects);
  if (!pair) {
    pair = pickRandom(projects, COUNT);
    clientPairs.set(projects, pair);
  }
  return pair;
}

const serverSnapshot = () => null;

/**
 * Two random Selected Works cards. Server render and hydration use the first
 * two projects; the client snapshot then switches to a random distinct pair
 * picked once on the client, so there is no hydration mismatch.
 */
export function FieldNotesMoreWork({ projects }: { projects: Project[] }) {
  const randomPair = useSyncExternalStore(
    subscribe,
    () => clientSnapshot(projects),
    serverSnapshot,
  );
  const picked = randomPair ?? projects.slice(0, COUNT);

  return (
    <section
      aria-labelledby="field-notes-closing-title"
      data-field-notes-more-work
      className="flex flex-col gap-8 md:gap-10"
    >
      <h2
        id="field-notes-closing-title"
        className="font-display text-[28px] font-bold uppercase leading-9 tracking-[-0.01em] text-text-dark md:text-[36px] md:leading-[1.1]"
      >
        More of the work
      </h2>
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
