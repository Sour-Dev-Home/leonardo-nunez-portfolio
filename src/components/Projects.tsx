import "../design/signature.css";
import type { Project } from "../lib/projects";
import { ProjectCard } from "./ProjectCard";

interface ProjectsProps {
  /** Every project; the featured ones are shown as cards. */
  projects: Project[];
}

export function Projects({ projects }: ProjectsProps) {
  const featured = projects.filter((project) => project.featured);
  return (
    <section id="work" className="section page reveal">
      <div className="section-head">
        <h2>Selected work</h2>
        <p className="meta">
          {featured.length} of {projects.length} projects. Each opens a case study.
        </p>
      </div>
      <div className="work-list">
        {featured.map((project) => (
          <ProjectCard key={project.name} project={project} />
        ))}
      </div>
    </section>
  );
}
