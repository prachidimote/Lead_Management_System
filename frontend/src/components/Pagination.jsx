export default function Pagination({ pagination, onPageChange }) {
  if (!pagination || pagination.total_records === 0) return null;

  const { current_page, per_page, total_records, total_pages } = pagination;
  const start = (current_page - 1) * per_page + 1;
  const end = Math.min(current_page * per_page, total_records);

  const pages = [];
  const startPage = Math.max(1, current_page - 2);
  const endPage = Math.min(total_pages, current_page + 2);
  for (let p = startPage; p <= endPage; p += 1) {
    pages.push(p);
  }

  return (
    <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center gap-2 pt-3 border-top">
      <div className="text-muted small">
        Showing {start}–{end} of {total_records} records (Page {current_page} of {total_pages})
      </div>

      {total_pages > 1 && (
        <nav aria-label="Leads pagination">
          <ul className="pagination pagination-sm mb-0">
            <li className={`page-item ${current_page <= 1 ? 'disabled' : ''}`}>
              <button
                type="button"
                className="page-link"
                onClick={() => onPageChange(current_page - 1)}
                disabled={current_page <= 1}
              >
                Previous
              </button>
            </li>

            {pages.map((p) => (
              <li key={p} className={`page-item ${p === current_page ? 'active' : ''}`}>
                <button
                  type="button"
                  className="page-link"
                  onClick={() => onPageChange(p)}
                >
                  {p}
                </button>
              </li>
            ))}

            <li className={`page-item ${current_page >= total_pages ? 'disabled' : ''}`}>
              <button
                type="button"
                className="page-link"
                onClick={() => onPageChange(current_page + 1)}
                disabled={current_page >= total_pages}
              >
                Next
              </button>
            </li>
          </ul>
        </nav>
      )}
    </div>
  );
}
