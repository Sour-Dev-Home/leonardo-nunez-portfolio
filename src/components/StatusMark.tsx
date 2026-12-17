import type { Project } from "../lib/projects";

/** The words a project's mark shows: retired, else its label, else "In progress"; a shipped project with no label has none. */
function statusText(project: Pick<Project, "status" | "statusLabel" | "retired">): string | undefined {
  if (project.retired) return "Retired";
  if (project.statusLabel) return project.statusLabel;
  return project.status === "in-progress" ? "In progress" : undefined;
}

// A dot (shipped), an accent ring (still being built) or a grey ring (retired). The state is always in the words;
// the mark only repeats it, so colour is never the only signal.
export function StatusMark({ project }: { project: Pick<Project, "status" | "statusLabel" | "retired"> }) {
  const text = statusText(project);
  if (!text) return null;
  const kind = project.retired ? "is-retired" : project.status === "in-progress" ? "is-building" : "";
  return <span className={["status", kind].filter(Boolean).join(" ")}>{text}</span>;
}
