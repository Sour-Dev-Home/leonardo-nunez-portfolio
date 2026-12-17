// A project's name as its Home card and its case-page header both show it. The same words and the same line breaks
// on both sides, so the browser can carry the title from one page to the other as one image (signature.css).
// Metaphor's name breaks after "Metaphor:" and sets "ReFantazio" on the ink splat; " accessibility mod" stays in
// the text for readers and search, hidden from sight, so the name is the same everywhere it is read.
export const METAPHOR = "metaphor-refantazio";

export function ProjectTitle({ slug, name }: { slug?: string; name: string }) {
  if (slug === METAPHOR) {
    return (
      <>
        Metaphor:
        <br /> <span className="hl">ReFantazio</span>
        <span className="visually-hidden"> accessibility mod</span>
      </>
    );
  }
  return <>{name}</>;
}
