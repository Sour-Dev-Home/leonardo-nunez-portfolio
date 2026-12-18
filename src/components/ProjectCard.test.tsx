import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { ProjectCard } from "./ProjectCard";
import type { Project } from "../lib/projects";

const baseProject: Project = {
  name: "Test Project",
  summary: "A test project.",
  description: "A much longer project description that belongs in the case study.",
  status: "shipped",
  stack: ["React", "TypeScript"],
  repoUrl: "https://github.com/example/test-project",
  order: 1,
  world: false,
  toc: false,
  featured: false,
  retired: false,
};

function renderCard(project: Project) {
  return render(<ProjectCard project={project} />);
}

describe("ProjectCard", () => {
  it("renders the name, the short summary and the stack, not the long description", () => {
    renderCard(baseProject);
    expect(screen.getByRole("heading", { name: "Test Project" })).toBeInTheDocument();
    expect(screen.getByText("A test project.")).toBeInTheDocument();
    expect(screen.queryByText(/much longer/)).not.toBeInTheDocument();
    expect(screen.getByText("React")).toBeInTheDocument();
  });

  it("keeps the title a link to the case study and adds a 'Read the case study' link under the stack", () => {
    const { container } = renderCard({ ...baseProject, slug: "test-project" });
    const title = screen.getByRole("link", { name: /^test project$/i });
    expect(title).toHaveAttribute("href", "/projects/test-project");
    expect(title).toHaveClass("work-card-link");
    const read = screen.getByRole("link", { name: /^Read the case study: test project →$/i });
    expect(read).toHaveAttribute("href", "/projects/test-project");
    expect(read).toHaveClass("read");
    expect(container.querySelector(".stack-list + .project-links")).toContainElement(read);
  });

  it("leaves the title plain, and has no 'Read' link, without a case study", () => {
    renderCard(baseProject);
    expect(screen.queryByRole("link", { name: /^test project$/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/read the case study/i)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^Repository: test project$/i })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Repo" })).not.toBeInTheDocument();
  });

  it("opens the demo in the same tab", () => {
    renderCard({ ...baseProject, liveUrl: "https://demo.example.com" });
    const demo = screen.getByRole("link", { name: "Open the demo" });
    expect(demo).toHaveAttribute("href", "https://demo.example.com");
    for (const a of screen.getAllByRole("link")) {
      expect(a).not.toHaveAttribute("target");
      expect(a).not.toHaveAttribute("rel");
    }
  });

  it("marks an in-progress project with a ring", () => {
    renderCard({ ...baseProject, status: "in-progress" });
    const mark = screen.getByText("In progress");
    expect(mark).toHaveClass("status", "is-building");
  });

  it("shows the status label as the mark, shipped (a dot) or not (a ring)", () => {
    const { unmount } = renderCard({ ...baseProject, status: "in-progress", statusLabel: "Released · v0.1.0" });
    expect(screen.getByText("Released · v0.1.0")).toHaveClass("status", "is-building");
    expect(screen.queryByText("In progress")).not.toBeInTheDocument();
    unmount();
    renderCard({ ...baseProject, statusLabel: "Shipped · public demo" });
    const mark = screen.getByText("Shipped · public demo");
    expect(mark).toHaveClass("status");
    expect(mark).not.toHaveClass("is-building");
  });

  it("marks a retired project 'Retired' with a grey ring", () => {
    renderCard({ ...baseProject, retired: true });
    expect(screen.getByText("Retired")).toHaveClass("status", "is-retired");
  });

  it("shows no mark for a shipped project without a label", () => {
    const { container } = renderCard(baseProject);
    expect(container.querySelector(".status")).toBeNull();
    expect(container.querySelector(".badge")).toBeNull();
  });

  it("renders at most five stack items, and they come from cardStack", () => {
    const stack = ["A", "B", "C", "D", "E", "F", "G"];
    const { container, unmount } = renderCard({ ...baseProject, stack, cardStack: ["G", "F", "E"] });
    expect([...container.querySelectorAll(".stack-list li")].map((li) => li.textContent)).toEqual(["G", "F", "E"]);
    unmount();
    const plain = renderCard({ ...baseProject, stack });
    expect(plain.container.querySelectorAll(".stack-list li")).toHaveLength(5);
  });

  it("applies is-compact when emphasis is secondary", () => {
    const { container } = renderCard({ ...baseProject, emphasis: "secondary" });
    expect(container.querySelector(".is-compact")).toBeInTheDocument();
  });

  it("does not apply is-compact by default", () => {
    const { container } = renderCard(baseProject);
    expect(container.querySelector(".is-compact")).not.toBeInTheDocument();
  });

  it("shows the cover in the 16:9 media slot, decorative, at its focus point", () => {
    const { container } = renderCard({ ...baseProject, cover: { src: "/covers/p.webp", focus: "50% 20%" } });
    const img = container.querySelector(".work-card-media img");
    expect(img).toHaveAttribute("src", "/covers/p.webp");
    expect(img).toHaveAttribute("alt", "");
    expect(img).toHaveAttribute("width", "1600");
    expect(img).toHaveAttribute("height", "900");
    expect(img).toHaveStyle({ objectPosition: "50% 20%" });
  });

  it("draws an animated cover in place of the picture, decorative and unfocusable", () => {
    const { container } = renderCard({ ...baseProject, cover: { src: "/covers/p.webp", anim: "gpu-fleet-pipeline" } });
    const slot = container.querySelector(".work-card-media.work-card-media-anim");
    expect(slot).toHaveAttribute("aria-hidden", "true");
    expect(slot?.querySelector("img")).toBeNull();
    const svg = slot?.querySelector("svg.fc");
    expect(svg).toHaveAttribute("focusable", "false");
    expect(svg?.querySelectorAll(".fc-st")).toHaveLength(6);
    expect(svg?.textContent).toContain("A hooded woman sits down across from him.");
  });

  it("renders no media slot at all without a cover", () => {
    const { container } = renderCard({ ...baseProject, ogImage: "/og/p.png" });
    expect(container.querySelector(".work-card-media")).not.toBeInTheDocument();
  });
});
