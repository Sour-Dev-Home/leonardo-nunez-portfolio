// The two things the Underlid header does with script: "lights off" shuts the eye (the stylesheet moves the lid and
// writes the sleeping wave), and the pupil looks a little towards the pointer. Under reduced motion the pupil stays.
const head = document.querySelector<HTMLElement>(".phead-underlid");
const button = head?.querySelector<HTMLButtonElement>(".ul-switch");

if (head && button) {
  // A prerendered page (Shell.astro's speculation rules) is not on screen yet: hold the opening's first frame, or the
  // eye would have opened before anyone saw it, and the lid would jump from where the card has it.
  if ((document as Document & { prerendering?: boolean }).prerendering) {
    head.classList.add("is-held");
    document.addEventListener("prerenderingchange", () => head.classList.remove("is-held"), { once: true });
  }

  button.addEventListener("click", () => {
    head.style.setProperty("--wait", "0s"); // the wait is for the first opening only
    // Its name is what it shows, so that it can be asked for by voice.
    button.setAttribute("aria-label", head.classList.toggle("is-night") ? "Lights on" : "Lights off");
  });

  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const within = (v: number) => Math.max(-1, Math.min(1, v));
  let due = 0;
  window.addEventListener(
    "pointermove",
    (event) => {
      if (calm.matches) return;
      due ||= requestAnimationFrame(() => {
        due = 0;
        const box = head.getBoundingClientRect();
        if (box.bottom < 0) return;
        const x = within((event.clientX - box.left - box.width * 0.75) / (box.width * 0.6));
        const y = within((event.clientY - box.top - 230) / 300);
        head.style.setProperty("--gaze-x", `${x * (x < 0 ? 14 : 46)}px`);
        head.style.setProperty("--gaze-y", `${y * 22}px`);
      });
    },
    { passive: true },
  );
}
