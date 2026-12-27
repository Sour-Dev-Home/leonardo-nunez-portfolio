import type { Project } from "../lib/projects";
import { StackList } from "./StackList";
import { ProjectLinks } from "./ProjectLinks";
import { StatusMark } from "./StatusMark";
import { FleetPipelineCover } from "./covers/FleetPipelineCover";
import { Motif } from "./signature/Motif";
import { ProjectTitle } from "./signature/ProjectTitle";
import { SIGNATURES } from "./signature/data";
import { Eye } from "./underlid/Eye";

interface ProjectCardProps {
  project: Project;
}

// A Home card (docs/STYLE.md, "Home cards"): in its project's colours, always showing the title, the status, the
// one-line description and (gpu-fleet) the animated pipeline cover. On hover or keyboard focus it opens in one
// smooth step to show its tools, one fact and the links; on touch it is open. The title link is stretched over
// the card (work.css); the other links sit above it. The corner drawing (satisfactory-dash and Metaphor only) is
// decoration. No JavaScript.
export function ProjectCard({ project }: ProjectCardProps) {
  const slug = project.slug;
  const sig = slug ? SIGNATURES[slug] : undefined;
  // gpu-fleet has the animated cover in the card, so it gets no corner drawing.
  const corner = sig && project.cover?.anim !== "gpu-fleet-pipeline" ? sig.motif : undefined;
  const title = <ProjectTitle slug={slug} name={project.name} />;
  // Underlid's card has one eye in its corner, which grows into the page's header, and its status above the name.
  const eye = slug === "underlid";
  const status = (
    <p className="work-card-status">
      <StatusMark project={project} />
    </p>
  );

  return (
    <article className="work-card project-card sig-box" data-skin={slug} data-vt={slug}>
      {corner && <Motif kind={corner} />}
      {eye && <Eye />}
      <div className="work-card-body">
        {eye && status}
        <h3>
          {slug ? (
            // Stretched over the whole card in work.css, so a click anywhere opens it.
            <a className="work-card-link" href={`/projects/${slug}`}>
              <span className="sig-title">{title}</span>
            </a>
          ) : (
            <span className="sig-title">{title}</span>
          )}
        </h3>
        {!eye && status}
        <p className="work-card-summary">{project.summary}</p>
        {project.cover?.anim === "gpu-fleet-pipeline" && (
          // Drawn in code and played by work.css ("Animated covers"); decorative like any cover.
          <div className="work-card-media work-card-media-anim" aria-hidden="true">
            <FleetPipelineCover />
          </div>
        )}
        <div className="work-card-more">
          <div>
            {/* Five tools at most: the case study has the full stack. */}
            <StackList stack={(project.cardStack ?? project.stack).slice(0, 5)} />
            {project.fact && <p className="work-card-fact">{project.fact}</p>}
            {/* "Read the case study" opens the row of links, so they wrap together. It is said in words, but not a link:
                the title link under it covers the card, and a second link to the same page is noise. */}
            <ProjectLinks
              project={project}
              card
              lead={
                slug && (
                  <span className="work-card-cta" aria-hidden="true">
                    Read the case study →
                  </span>
                )
              }
            />
          </div>
        </div>
      </div>
    </article>
  );
}
