import type { Project } from "../lib/projects";

interface ProjectLinksProps {
  project: Project;
}

// "Read the case study" first (the title link is stretched over the whole card; this one says so in words),
// then the repository and the demo. Every link opens in the same tab.
export function ProjectLinks({ project }: ProjectLinksProps) {
  if (!project.slug && !project.repoUrl && !project.liveUrl) {
    return null;
  }

  return (
    <div className="project-links">
      {project.slug && (
        <a className="read" href={`/projects/${project.slug}`}>
          Read the case study →
        </a>
      )}
      {project.liveUrl && <a href={project.liveUrl}>Open the demo</a>}
      {project.repoUrl && <a href={project.repoUrl}>Repository</a>}
    </div>
  );
}
