import type { Project } from "@/lib/content/types";

/** Card and hero alt text: the `heroAlt` frontmatter, falling back to the project name. */
export function projectHeroAlt(project: Pick<Project, "heroAlt" | "title">) {
  return project.heroAlt || `${project.title} project preview`;
}
