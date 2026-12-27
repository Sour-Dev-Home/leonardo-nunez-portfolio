// Underlid's eye, on its Home card and as its case page's header: the white, the pupil and the lid are three parts, so
// that the card-to-page transition can grow each on its own (signature.css). Decoration only.
export function Eye() {
  return (
    <div className="ul-ball" aria-hidden="true">
      <div className="ul-iris">
        <i />
      </div>
      <div className="ul-lid" />
    </div>
  );
}
