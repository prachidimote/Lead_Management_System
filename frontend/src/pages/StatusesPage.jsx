import { useCallback, useEffect, useState } from 'react';
import axiosClient, { extractApiError } from '../api/axiosClient';
import AlertMessage from '../components/AlertMessage';
import DataTable from '../components/DataTable';
import FormField from '../components/FormField';
import StatusBadge from '../components/StatusBadge';

export default function StatusesPage() {
  const [statuses, setStatuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingStatus, setEditingStatus] = useState(null);
  const [name, setName] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchStatuses = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axiosClient.get('/statuses', { params: { include_inactive: 1 } });
      setStatuses(res.data?.data?.statuses || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load statuses.').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatuses();
  }, [fetchStatuses]);

  const openAdd = () => {
    setEditingStatus(null);
    setName('');
    setFieldError('');
    setModalOpen(true);
  };

  const openEdit = (st) => {
    setEditingStatus(st);
    setName(st.name || '');
    setFieldError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || trimmed.length < 2) {
      setFieldError('Status name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    setFieldError('');
    setError('');
    try {
      if (editingStatus) {
        await axiosClient.put(`/statuses/${editingStatus.id}`, { name: trimmed });
        setSuccess(`Status "${trimmed}" updated.`);
      } else {
        await axiosClient.post('/statuses', { name: trimmed });
        setSuccess(`Status "${trimmed}" created.`);
      }
      setModalOpen(false);
      fetchStatuses();
    } catch (err) {
      const parsed = extractApiError(err, 'Failed to save status.');
      setFieldError(parsed.fieldErrors?.name || parsed.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (st) => {
    setError('');
    try {
      const nextActive = Number(st.is_active) === 1 ? 0 : 1;
      await axiosClient.patch(`/statuses/${st.id}/status`, { is_active: nextActive });
      setSuccess(`Status "${st.name}" ${nextActive === 1 ? 'activated' : 'deactivated'}.`);
      fetchStatuses();
    } catch (err) {
      setError(extractApiError(err, 'Failed to update status.').message);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Status Name',
      render: (row) => <StatusBadge status={row.name} />,
    },
    {
      key: 'is_active',
      label: 'State',
      render: (row) =>
        Number(row.is_active) === 1 ? (
          <span className="badge bg-success">Active</span>
        ) : (
          <span className="badge bg-secondary">Inactive</span>
        ),
    },
    {
      key: 'actions',
      label: 'Actions',
      headerClassName: 'text-end',
      cellClassName: 'text-end text-nowrap',
      render: (row) => {
        const active = Number(row.is_active) === 1;
        return (
          <div className="btn-group btn-group-sm">
            <button
              type="button"
              className="btn btn-outline-primary"
              onClick={() => openEdit(row)}
            >
              Edit
            </button>
            <button
              type="button"
              className={`btn ${active ? 'btn-outline-danger' : 'btn-outline-success'}`}
              onClick={() => handleToggle(row)}
            >
              {active ? 'Deactivate' : 'Activate'}
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <h2 className="h4 fw-bold mb-0">Status Management</h2>
          <p className="text-muted small mb-0">
            Manage lead pipeline statuses (statuses are deactivated instead of deleted)
          </p>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={openAdd}>
          + Add Status
        </button>
      </div>

      <AlertMessage type="success" message={success} onClose={() => setSuccess('')} />
      <AlertMessage type="danger" message={error} onClose={() => setError('')} />

      <div className="card">
        <div className="card-body">
          <DataTable
            columns={columns}
            rows={statuses}
            loading={loading}
            emptyMessage="No statuses found."
          />
        </div>
      </div>

      {modalOpen && (
        <div className="modal-backdrop-custom" role="dialog" aria-modal="true">
          <div className="modal-dialog modal-dialog-centered w-100" style={{ maxWidth: '440px' }}>
            <div className="modal-content shadow">
              <div className="modal-header">
                <h5 className="modal-title">{editingStatus ? 'Edit Status' : 'Add Status'}</h5>
                <button
                  type="button"
                  className="btn-close"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                />
              </div>
              <form onSubmit={handleSave} noValidate>
                <div className="modal-body">
                  <FormField label="Status Name" name="status-name" error={fieldError} required>
                    <input
                      id="status-name"
                      type="text"
                      className={`form-control ${fieldError ? 'is-invalid' : ''}`}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      disabled={saving}
                    />
                  </FormField>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    disabled={saving}
                    onClick={() => setModalOpen(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
