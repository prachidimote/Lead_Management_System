export default function SearchFilterBar({
  search,
  onSearchChange,
  statusId,
  onStatusChange,
  statuses,
  onReset,
  onSubmit,
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (onSubmit) onSubmit();
      }}
      className="row g-2 align-items-end mb-3"
    >
      <div className="col-12 col-md-5">
        <label htmlFor="lead-search" className="form-label small text-muted mb-1">
          Search (Name or Phone)
        </label>
        <input
          id="lead-search"
          type="text"
          className="form-control"
          placeholder="Search by lead name or phone..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      <div className="col-12 col-md-4">
        <label htmlFor="lead-status-filter" className="form-label small text-muted mb-1">
          Filter by Status
        </label>
        <select
          id="lead-status-filter"
          className="form-select"
          value={statusId}
          onChange={(e) => onStatusChange(e.target.value)}
        >
          <option value="">All Statuses</option>
          {statuses.map((st) => (
            <option key={st.id} value={st.id}>
              {st.name}
            </option>
          ))}
        </select>
      </div>

      <div className="col-12 col-md-3 d-flex gap-2">
        <button type="submit" className="btn btn-primary flex-grow-1">
          Apply
        </button>
        <button
          type="button"
          className="btn btn-outline-secondary"
          onClick={onReset}
          disabled={!search && !statusId}
        >
          Reset
        </button>
      </div>
    </form>
  );
}
