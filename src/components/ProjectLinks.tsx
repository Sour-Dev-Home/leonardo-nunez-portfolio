import type { ReactNode } from "react";
import type { Project } from "../lib/projects";

interface ProjectLinksProps {
  project: Project;
  /** On a card: adds the project's name (hidden) to each link, so a list of links names what each one is. */
  card?: boolean;
  /** On a card: a non-link line (the card's "Read the case study") that opens the same row, so it wraps with the links. */
  lead?: ReactNode;
}

// The demo and the repository. On a Home card the title link is stretched over the whole card and says "Read the
// case study" for sighted readers (a non-link line), so these two sit above it with their own focus styles. Every
// link opens in the same tab.
export function ProjectLinks({ project, card = false, lead }: ProjectLinksProps) {
  const name = card && <span className="visually-hidden">: {project.name}</span>;
  if (!lead && !project.repoUrl && !project.liveUrl) {
    return null;
  }

  return (
    <div className="project-links">
      {lead}
      {project.liveUrl && (
        <a href={project.liveUrl}>
          Open the demo{name}
        </a>
      )}
      {project.repoUrl && <a href={project.repoUrl}>Repository{name}</a>}
    </div>
  );
}
