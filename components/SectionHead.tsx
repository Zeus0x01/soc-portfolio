export function SectionHead({
  index,
  title,
  note,
}: {
  index: string;
  title: string;
  note?: string;
}) {
  return (
    <div className="sec-head">
      <span className="sec-head__index">{index}</span>
      <div className="sec-head__text">
        <h2 className="sec-head__title">{title}</h2>
        {note ? <p className="sec-head__note">{note}</p> : null}
      </div>
    </div>
  );
}
