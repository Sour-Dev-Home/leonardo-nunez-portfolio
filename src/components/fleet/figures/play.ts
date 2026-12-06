// Replays a figure's sequence once, the first time it comes near the viewport: one class, then CSS does the rest
// (figures.css). Under prefers-reduced-motion the class changes nothing, so the finished still stays.
import { whenVisible } from "../../../design/figure/lazy";

for (const el of document.querySelectorAll<HTMLElement>("[data-ff-play]")) {
  whenVisible(el, () => el.classList.add("play"));
}
