// The rail marker: a small mark beside the current section in the sticky rail. It moves only when the reader reaches
// another section, never on every scroll step. The current section is the last one whose top has passed 35% of the
// window's height. An IntersectionObserver on the sections wakes this up; it reads their positions only then.
const nav = document.querySelector<HTMLElement>(".rail nav");
const mark = nav?.querySelector<HTMLElement>(".rail-mark");

if (nav && mark) {
  const links = [...nav.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')];
  const targets = links.map((a) => document.getElementById(a.hash.slice(1)));
  let current = -1;

  const update = () => {
    const line = window.innerHeight * 0.35;
    let at = 0;
    targets.forEach((t, i) => {
      if (t && t.getBoundingClientRect().top <= line) at = i;
    });
    if (at === current) return;
    current = at;
    links.forEach((a, i) => (i === at ? a.setAttribute("aria-current", "location") : a.removeAttribute("aria-current")));
    const link = links[at];
    nav.style.setProperty("--mark-k", String(at)); // how far down the list: Underlid's eye closes by it
    nav.style.setProperty("--mark-y", `${link.offsetTop + link.offsetHeight / 2}px`);
    mark.classList.remove("is-ping");
    void mark.getBoundingClientRect(); // restart the ping
    mark.classList.add("is-ping");
  };

  const observer = new IntersectionObserver(update, { rootMargin: "-35% 0px -65% 0px", threshold: [0, 1] });
  targets.forEach((t) => t && observer.observe(t));
  window.addEventListener("resize", () => {
    current = -1;
    update();
  });
  update();
}
