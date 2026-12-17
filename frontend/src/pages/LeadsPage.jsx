import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosClient, { extractApiError } from '../api/axiosClient';
import AlertMessage from '../components/AlertMessage';
import ConfirmDialog from '../components/ConfirmDialog';
import DataTable from '../components/DataTable';
import ImportCsvModal from '../components/ImportCsvModal';
import Pagination from '../components/Pagination';
import SearchFilterBar from '../components/SearchFilterBar';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { formatDateTime } from '../utils/formatters';

export default function LeadsPage() {
  const { isAdmin } = useAuth();

  const [leads, setLeads] = useState([]);
  const [statuses, setStatuses] = useState([]);
  const [pagination, setPagination] = useState({
    current_page: 1,
    per_page: 10,
    total_records: 0,
    total_pages: 1,
  });

  const [searchInput, setSearchInput] = useState('');
  const [statusInput, setStatusInput] = useState('');
  const [appliedFilters, setAppliedFilters] = useState({ search: '', status_id: '' });
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [importOpen, setImportOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    axiosClient
      .get('/statuses')
      .then((res) => setStatuses(res.data?.data?.statuses || []))
      .catch(() => {});
  }, []);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        page,
        per_page: 10,
      };
      if (appliedFilters.search.trim()) {
        params.search = appliedFilters.search.trim();
      }
      if (appliedFilters.status_id) {
        params.status_id = appliedFilters.status_id;
      }

      const res = await axiosClient.get('/leads', { params });
      setLeads(res.data?.data?.leads || []);
      if (res.data?.data?.pagination) {
        setPagination(res.data.data.pagination);
      }
    } catch (err) {
      setError(extractApiError(err, 'Failed to load leads.').message);
    } finally {
      setLoading(false);
    }
  }, [page, appliedFilters]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  const handleApplyFilters = () => {
    setPage(1);
    setAppliedFilters({ search: searchInput, status_id: statusInput });
  };

  const handleStatusSelect = (nextStatus) => {
    setStatusInput(nextStatus);
    setPage(1);
    setAppliedFilters({ search: searchInput, status_id: nextStatus });
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setStatusInput('');
    setPage(1);
    setAppliedFilters({ search: '', status_id: '' });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setError('');
    try {
      await axiosClient.delete(`/leads/${deleteTarget.id}`);
      setSuccess(`Lead "${deleteTarget.name}" deleted.`);
      setDeleteTarget(null);
      if (leads.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        fetchLeads();
      }
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete lead.').message);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    setError('');
    try {
      const params = {};
      if (appliedFilters.search.trim()) params.search = appliedFilters.search.trim();
      if (appliedFilters.status_id) params.status_id = appliedFilters.status_id;

      const res = await axiosClient.get('/leads/export', {
        params,
        responseType: 'blob',
      });

      const url = URL.createObjectURL(new Blob([res.data], { type: 'text/csv;charset=utf-8;' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'leads_export.csv');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(extractApiError(err, 'Failed to export CSV.').message);
    } finally {
      setExporting(false);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Name',
      render: (row) => (
        <Link to={`/leads/${row.id}`} className="fw-semibold text-decoration-none">
          {row.name}
        </Link>
      ),
    },
    {
      key: 'phone',
      label: 'Phone',
      render: (row) => (
        <span className="text-nowrap">
          {row.country_code} {row.phone}
        </span>
      ),
    },
    {
      key: 'status_name',
      label: 'Status',
      render: (row) => <StatusBadge status={row.status_name} />,
    },
    ...(isAdmin
      ? [
          {
            key: 'creator_name',
            label: 'Created By',
            render: (row) => <span className="small">{row.creator_name || '—'}</span>,
          },
        ]
      : []),
    {
      key: 'updated_at',
      label: 'Last Updated',
      render: (row) => <span className="small text-muted">{formatDateTime(row.updated_at)}</span>,
    },
    {
      key: 'actions',
      label: 'Actions',
      headerClassName: 'text-end',
      cellClassName: 'text-end text-nowrap',
      render: (row) => (
        <div className="btn-group btn-group-sm">
          <Link to={`/leads/${row.id}`} className="btn btn-outline-secondary">
            View
          </Link>
          <Link to={`/leads/${row.id}/edit`} className="btn btn-outline-primary">
            Edit
          </Link>
          <button
            type="button"
            className="btn btn-outline-danger"
            onClick={() => setDeleteTarget(row)}
          >
            Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h2 className="h4 fw-bold mb-0">Leads</h2>
          <p className="text-muted small mb-0">
            {isAdmin ? 'All leads across the organization' : 'Your personal leads'}
          </p>
        </div>

        <div className="d-flex flex-wrap gap-2">
          {isAdmin && (
            <>
              <button
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={() => setImportOpen(true)}
              >
                Import CSV
              </button>
              <button
                type="button"
                className="btn btn-outline-success btn-sm"
                onClick={handleExport}
                disabled={exporting}
              >
                {exporting ? 'Exporting...' : 'Export CSV'}
              </button>
            </>
          )}
          <Link to="/leads/new" className="btn btn-primary btn-sm">
            + Add Lead
          </Link>
        </div>
      </div>

      <AlertMessage type="success" message={success} onClose={() => setSuccess('')} />
      <AlertMessage type="danger" message={error} onClose={() => setError('')} />

      <div className="card">
        <div className="card-body">
          <SearchFilterBar
            search={searchInput}
            onSearchChange={setSearchInput}
            statusId={statusInput}
            onStatusChange={handleStatusSelect}
            statuses={statuses}
            onSubmit={handleApplyFilters}
            onReset={handleResetFilters}
          />

          <DataTable
            columns={columns}
            rows={leads}
            loading={loading}
            emptyMessage="No leads match your current filters."
          />

          <Pagination pagination={pagination} onPageChange={setPage} />
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Lead"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This also removes its follow-up history.`}
        confirmText="Delete"
        loading={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />

      {isAdmin && (
        <ImportCsvModal
          open={importOpen}
          onClose={() => setImportOpen(false)}
          onImported={() => {
            setPage(1);
            fetchLeads();
          }}
        />
      )}
    </div>
  );
}
