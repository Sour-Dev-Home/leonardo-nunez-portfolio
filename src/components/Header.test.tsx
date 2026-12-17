import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { Header } from "./Header";

describe("Header", () => {
  it("links to the work and contact sections from any page, and to the About page", () => {
    render(<Header />);
    expect(screen.getByRole("link", { name: "Work" })).toHaveAttribute("href", "/#work");
    expect(screen.getByRole("link", { name: "About" })).toHaveAttribute("href", "/about");
    expect(screen.getByRole("link", { name: "Contact" })).toHaveAttribute("href", "/#contact");
  });

  it("has Work, Decisions, About and Contact, in that order, Decisions linking to /decisions", () => {
    render(<Header />);
    const nav = screen.getByRole("navigation", { name: "Main" });
    const links = Array.from(nav.querySelectorAll("a")).map((a) => [a.textContent, a.getAttribute("href")]);
    expect(links).toEqual([
      ["Work", "/#work"],
      ["Decisions", "/decisions"],
      ["About", "/about"],
      ["Contact", "/#contact"],
    ]);
  });

  it("marks Decisions as the current page on /decisions", () => {
    render(<Header current="/decisions" />);
    expect(screen.getByRole("link", { name: "Decisions" })).toHaveAttribute("aria-current", "page");
  });

  it("links the brand back to home, scrolling to top on a same-document navigation", () => {
    render(<Header />);
    expect(screen.getByRole("link", { name: "Leonardo Nunez" })).toHaveAttribute("href", "/#top");
  });

  it("marks the current page in the nav", () => {
    render(<Header current="/about" />);
    expect(screen.getByRole("link", { name: "About" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Work" })).not.toHaveAttribute("aria-current");
  });
});
