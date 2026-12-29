import { ProjectCard } from "@/components/ProjectCard";
import { ScrollFocal } from "@/components/ScrollFocal";
import type { Project } from "@/lib/content/types";

type SelectedWorksGridProps = {
  projects: Project[];
  headingLevel?: "h2" | "h3";
};

export function SelectedWorksGrid({
  projects,
  headingLevel = "h3",
}: SelectedWorksGridProps) {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
      {projects.map((project) => (
        <ScrollFocal key={project.slug} className="h-full [&>article]:h-full">
          <ProjectCard project={project} headingLevel={headingLevel} />
        </ScrollFocal>
      ))}
    </div>
  );
}
