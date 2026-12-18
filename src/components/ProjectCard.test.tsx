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

  it("keeps the title a link to the case study, with no second link to it (the title link is stretched over the card)", () => {
    const { container } = renderCard({ ...baseProject, slug: "test-project" });
    const title = screen.getByRole("link", { name: /^test project$/i });
    expect(title).toHaveAttribute("href", "/projects/test-project");
    expect(title).toHaveClass("work-card-link");
    expect(screen.queryByRole("link", { name: /read the case study/i })).not.toBeInTheDocument();
    // Said in words for sighted readers, but not a link and hidden from screen readers (the title link says it).
    const cta = container.querySelector(".work-card-cta");
    expect(cta).toHaveTextContent("Read the case study →");
    expect(cta).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelectorAll("a")).toHaveLength(2);
    expect(container.querySelector("a a")).toBeNull();
  });

  it("puts 'Read the case study' and the links on one row, with no extra anchors", () => {
    const { container } = renderCard({ ...baseProject, slug: "test-project", liveUrl: "https://demo.example.com" });
    const row = container.querySelector(".work-card-more .project-links")!;
    expect(row.querySelector(".work-card-cta")).toHaveTextContent("Read the case study →");
    expect(row.querySelectorAll("a")).toHaveLength(2);
    expect(row.firstElementChild).toHaveClass("work-card-cta");
    expect(container.querySelector("a a")).toBeNull();
  });

  it("still shows 'Read the case study' when a project has no links", () => {
    const { container } = renderCard({ ...baseProject, slug: "test-project", repoUrl: undefined, liveUrl: undefined });
    expect(container.querySelector(".work-card-cta")).toHaveTextContent("Read the case study →");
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
    const demo = screen.getByRole("link", { name: "Open the demo: Test Project" });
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

  it("shows one fact, in the opened part with the tools and links, when the project has one", () => {
    const { container, unmount } = renderCard({ ...baseProject, fact: "A checked fact." });
    expect(container.querySelector(".work-card-more .work-card-fact")).toHaveTextContent("A checked fact.");
    unmount();
    expect(renderCard(baseProject).container.querySelector(".work-card-fact")).toBeNull();
  });

  it("puts the card in its project's skin and view-transition group, and draws the corner drawing only for belts and rings", () => {
    const draw = (slug: string, anim?: "gpu-fleet-pipeline") =>
      renderCard({ ...baseProject, slug, cover: anim ? { src: "/c.webp", anim } : undefined }).container;
    const satis = draw("satisfactory-dash");
    expect(satis.querySelector("article")).toHaveAttribute("data-skin", "satisfactory-dash");
    expect(satis.querySelector("article")).toHaveAttribute("data-vt", "satisfactory-dash");
    expect(satis.querySelector("svg.motif-belts")).toHaveAttribute("aria-hidden", "true");
    expect(draw("metaphor-refantazio").querySelector("svg.motif-rings")).toHaveAttribute("aria-hidden", "true");
    expect(draw("gpu-fleet", "gpu-fleet-pipeline").querySelector("svg.motif")).toBeNull();
  });

  it("breaks Metaphor's title after the colon and sets ReFantazio on the splat; the name is still all there as text", () => {
    const { container } = renderCard({ ...baseProject, name: "Metaphor: ReFantazio accessibility mod", slug: "metaphor-refantazio" });
    const title = container.querySelector(".sig-title")!;
    expect(title.querySelector("br")).not.toBeNull();
    expect(title.querySelector(".hl")).toHaveTextContent("ReFantazio");
    expect(title.textContent).toBe("Metaphor: ReFantazio accessibility mod");
  });

  it("has no thumbnail slot: only the animated cover is left on a card", () => {
    const { container } = renderCard({ ...baseProject, cover: { src: "/covers/p.webp" } });
    expect(container.querySelector(".work-card-media")).toBeNull();
    expect(container.querySelector("img")).toBeNull();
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
