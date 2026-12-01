export const StatusPill = ({ s }) => <span className={`pill ${s}`}>{s}</span>;

export function Pager({ meta, onPage }) {
  if (!meta || meta.last_page <= 1) return null;
  return (
    <div className="row pager">
      <button className="btn ghost" disabled={meta.current_page <= 1} onClick={() => onPage(meta.current_page - 1)}>Previous</button>
      <span>Page {meta.current_page} of {meta.last_page}</span>
      <button className="btn ghost" disabled={meta.current_page >= meta.last_page} onClick={() => onPage(meta.current_page + 1)}>Next</button>
    </div>
  );
}
