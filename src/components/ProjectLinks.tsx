import type { Project } from "../lib/projects";

interface ProjectLinksProps {
  project: Project;
  /** On a card: adds the link to the case study, and the project's name (hidden) to each link. */
  card?: boolean;
}

// On a card, "Read the case study" first (the title link is stretched over the whole card; this one says so in words),
// then the demo and the repository. A case study's own header leaves it out: it would link to itself. Every link opens in the same tab.
export function ProjectLinks({ project, card = false }: ProjectLinksProps) {
  const readable = card && project.slug;
  const name = card && <span className="visually-hidden">: {project.name}</span>;
  if (!readable && !project.repoUrl && !project.liveUrl) {
    return null;
  }

  return (
    <div className="project-links">
      {readable && (
        <a className="read" href={`/projects/${project.slug}`}>
          {/* One span: the link is a flex box, which would drop the space before the arrow. */}
          <span>Read the case study{name} →</span>
        </a>
      )}
      {project.liveUrl && <a href={project.liveUrl}>Open the demo</a>}
      {project.repoUrl && <a href={project.repoUrl}>Repository{name}</a>}
    </div>
  );
}
