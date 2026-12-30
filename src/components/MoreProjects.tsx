import type { Project } from "../lib/projects";
import { StatusMark } from "./StatusMark";

// The projects that are not cards: a plain line each. The name links to the case study if there is one, else to
// the project itself on this site, else to the repository. Only a retired project carries a mark.
export function MoreProjects({ projects }: { projects: Project[] }) {
  const rest = projects.filter((project) => !project.featured);
  return (
    <section id="more" className="section page reveal">
      <div className="section-head">
        <h2>More projects</h2>
      </div>
      <ul className="more">
        {rest.map((project) => {
          const href = project.slug ? `/projects/${project.slug}` : (project.page ?? project.repoUrl);
          return (
            <li key={project.name}>
              <h3>{href ? <a href={href}>{project.name}</a> : project.name}</h3>
              <p>
                {project.summary} {project.retired && <StatusMark project={project} />}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
