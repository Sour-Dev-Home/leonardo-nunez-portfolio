import { Fragment } from "react";
import "../design/how.css";
import { HOW_PULL_REQUEST, HOW_SPLIT, HOW_STEPS, HOW_TEST } from "../data/how-i-work";

// The test's name may only break after an underscore, so it stays readable on a phone.
const testName = HOW_TEST.split("_").map((word, i) => (
  <Fragment key={i}>
    {i > 0 && (
      <>
        _<wbr />
      </>
    )}
    {word}
  </Fragment>
));

/** The one figure: the same test, before the fix and after it. The state is in the words; the colour only repeats it. */
function RedThenGreen() {
  return (
    <figure className="how-test">
      <figcaption>
        <code>{testName}</code>
      </figcaption>
      <ol>
        <li className="is-failed">
          <b>Failed</b> before the fix
        </li>
        <li className="is-passed">
          <b>Passed</b> after it
        </li>
      </ol>
    </figure>
  );
}

// One real change to Umbrapen in five steps, then who does what. It has no `reveal`: this section doesn't fade in.
export function HowIWork() {
  return (
    <section id="how" className="section page">
      <div className="section-head">
        <h2>How I work</h2>
      </div>
      <div>
        <p className="how-lead">
          One real change to Umbrapen, <b>from question to fix.</b>
        </p>
        <ol className="how-steps">
          {HOW_STEPS.map(({ title, text, measured }, i) => (
            <li key={title}>
              <span className="how-n" aria-hidden="true">
                {i + 1}
              </span>
              <h3>{title}</h3>
              <div className="how-text">
                <p>{text}</p>
                {measured && <p className="how-measured">{measured}</p>}
                {title === "The fix" && <RedThenGreen />}
                {title === "The second look" && (
                  <p className="how-proof">
                    <a href={HOW_PULL_REQUEST}>The pull request on GitHub</a>
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
        <dl className="how-split">
          {HOW_SPLIT.map(({ who, what }) => (
            <div key={who}>
              <dt>{who}</dt>
              <dd>{what}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
