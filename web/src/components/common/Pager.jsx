// "42 orders · page 2 of 5" with Previous and Next. Hidden for a single page.
export default function Pager({ pagination, total, noun, disabled, onChange }) {
  if (!pagination || pagination.total_pages <= 1) return null;
  const { current_page: page, total_pages: pages } = pagination;

  return (
    <div className="pager">
      <span className="muted small">
        {total} {noun} · page {page} of {pages}
      </span>
      <div>
        <button type="button" className="btn-small" disabled={disabled || page <= 1} onClick={() => onChange(page - 1)}>
          ← Previous
        </button>
        <button type="button" className="btn-small" disabled={disabled || page >= pages} onClick={() => onChange(page + 1)}>
          Next →
        </button>
      </div>
    </div>
  );
}
