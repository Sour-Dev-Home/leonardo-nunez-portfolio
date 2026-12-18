const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-16" becomes "16 Dec 2026". */
function shortDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

interface ProofRowProps {
  /** satisfactory-dash's `liveUrl`. */
  demoUrl: string;
  /** Written decision records across the projects, and the date they were counted (src/data/records.json). */
  total: number;
  counted: string;
}

// Three facts, each linked to where it can be checked. The merge count is the lanes repository's merged pull requests.
export function ProofRow({ demoUrl, total, counted }: ProofRowProps) {
  return (
    <div className="page reveal">
      <ul className="proof-row" id="proof">
        <li>
          <span className="proof-n">Live</span>
          <span className="proof-t">
            <a href="/projects/satisfactory-dash">In production on AWS</a>, with a <a href={demoUrl}>public demo</a> anyone can open
          </span>
        </li>
        <li>
          <span className="proof-n">{total}</span>
          <span className="proof-t">
            <a href="/decisions">written decisions</a> across 4 projects <small>counted {shortDate(counted)}</small>
          </span>
        </li>
        <li>
          <span className="proof-n">368</span>
          <span className="proof-t">
            <a href="/projects/lanes">pull requests merged</a> in my own merge-gate project
          </span>
        </li>
      </ul>
    </div>
  );
}
