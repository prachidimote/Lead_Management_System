import { useCallback, useEffect, useState } from 'react';
import axiosClient, { extractApiError } from '../api/axiosClient';
import AlertMessage from '../components/AlertMessage';
import ConfirmDialog from '../components/ConfirmDialog';
import DataTable from '../components/DataTable';
import FormField from '../components/FormField';
import { useAuth } from '../context/AuthContext';
import { formatDateTime } from '../utils/formatters';

const EMPTY_FORM = { name: '', email: '', password: '', role: 'user' };

export default function UsersPage() {
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [toggleTarget, setToggleTarget] = useState(null);
  const [toggling, setToggling] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axiosClient.get('/users');
      setUsers(res.data?.data?.users || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load users.').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const openAddModal = () => {
    setEditingUser(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
    setModalOpen(true);
  };

  const openEditModal = (u) => {
    setEditingUser(u);
    setForm({
      name: u.name || '',
      email: u.email || '',
      password: '',
      role: u.role || 'user',
    });
    setFieldErrors({});
    setModalOpen(true);
  };

  const validateForm = () => {
    const errs = {};
    if (!form.name.trim() || form.name.trim().length < 2) {
      errs.name = 'Name must be at least 2 characters.';
    }
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errs.email = 'Valid email address is required.';
    }
    if (!editingUser && form.password.length < 6) {
      errs.password = 'Password must be at least 6 characters.';
    } else if (editingUser && form.password && form.password.length < 6) {
      errs.password = 'New password must be at least 6 characters.';
    }
    if (!['admin', 'user'].includes(form.role)) {
      errs.role = 'Invalid role selected.';
    }
    return errs;
  };

  const handleSaveUser = async (e) => {
    e.preventDefault();
    const errs = validateForm();
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSaving(true);
    setError('');
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        role: form.role,
      };
      if (form.password) {
        payload.password = form.password;
      }

      if (editingUser) {
        await axiosClient.put(`/users/${editingUser.id}`, payload);
        setSuccess(`User "${payload.name}" updated.`);
      } else {
        await axiosClient.post('/users', payload);
        setSuccess(`User "${payload.name}" created.`);
      }

      setModalOpen(false);
      fetchUsers();
    } catch (err) {
      const parsed = extractApiError(err, 'Failed to save user.');
      setFieldErrors(parsed.fieldErrors);
      if (Object.keys(parsed.fieldErrors).length === 0) {
        setError(parsed.message);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleConfirm = async () => {
    if (!toggleTarget) return;
    setToggling(true);
    setError('');
    try {
      const nextActive = Number(toggleTarget.is_active) === 1 ? 0 : 1;
      await axiosClient.patch(`/users/${toggleTarget.id}/status`, { is_active: nextActive });
      setSuccess(
        `User "${toggleTarget.name}" ${nextActive === 1 ? 'activated' : 'deactivated'}.`
      );
      setToggleTarget(null);
      fetchUsers();
    } catch (err) {
      setError(extractApiError(err, 'Failed to update user status.').message);
      setToggleTarget(null);
    } finally {
      setToggling(false);
    }
  };

  const columns = [
    { key: 'name', label: 'Name', render: (row) => <span className="fw-semibold">{row.name}</span> },
    { key: 'email', label: 'Email' },
    {
      key: 'role',
      label: 'Role',
      render: (row) => (
        <span className={`badge ${row.role === 'admin' ? 'bg-warning text-dark' : 'bg-info text-dark'}`}>
          {row.role.toUpperCase()}
        </span>
      ),
    },
    {
      key: 'is_active',
      label: 'Status',
      render: (row) =>
        Number(row.is_active) === 1 ? (
          <span className="badge bg-success">Active</span>
        ) : (
          <span className="badge bg-secondary">Inactive</span>
        ),
    },
    {
      key: 'created_at',
      label: 'Created',
      render: (row) => <span className="small text-muted">{formatDateTime(row.created_at)}</span>,
    },
    {
      key: 'actions',
      label: 'Actions',
      headerClassName: 'text-end',
      cellClassName: 'text-end text-nowrap',
      render: (row) => {
        const isSelf = Number(row.id) === Number(currentUser?.id);
        const active = Number(row.is_active) === 1;
        return (
          <div className="btn-group btn-group-sm">
            <button
              type="button"
              className="btn btn-outline-primary"
              onClick={() => openEditModal(row)}
            >
              Edit
            </button>
            <button
              type="button"
              className={`btn ${active ? 'btn-outline-danger' : 'btn-outline-success'}`}
              disabled={isSelf}
              title={isSelf ? 'You cannot deactivate your own account' : undefined}
              onClick={() => setToggleTarget(row)}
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
          <h2 className="h4 fw-bold mb-0">User Management</h2>
          <p className="text-muted small mb-0">Create, edit, and activate or deactivate accounts</p>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={openAddModal}>
          + Add User
        </button>
      </div>

      <AlertMessage type="success" message={success} onClose={() => setSuccess('')} />
      <AlertMessage type="danger" message={error} onClose={() => setError('')} />

      <div className="card">
        <div className="card-body">
          <DataTable columns={columns} rows={users} loading={loading} emptyMessage="No users found." />
        </div>
      </div>

      {modalOpen && (
        <div className="modal-backdrop-custom" role="dialog" aria-modal="true">
          <div className="modal-dialog modal-dialog-centered w-100" style={{ maxWidth: '500px' }}>
            <div className="modal-content shadow">
              <div className="modal-header">
                <h5 className="modal-title">{editingUser ? 'Edit User' : 'Add New User'}</h5>
                <button
                  type="button"
                  className="btn-close"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                />
              </div>
              <form onSubmit={handleSaveUser} noValidate>
                <div className="modal-body">
                  <FormField label="Name" name="user-name" error={fieldErrors.name} required>
                    <input
                      id="user-name"
                      type="text"
                      className={`form-control ${fieldErrors.name ? 'is-invalid' : ''}`}
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      disabled={saving}
                    />
                  </FormField>

                  <FormField label="Email" name="user-email" error={fieldErrors.email} required>
                    <input
                      id="user-email"
                      type="email"
                      className={`form-control ${fieldErrors.email ? 'is-invalid' : ''}`}
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      disabled={saving}
                    />
                  </FormField>

                  <FormField
                    label="Password"
                    name="user-password"
                    error={fieldErrors.password}
                    required={!editingUser}
                    helpText={editingUser ? 'Leave blank to keep the existing password.' : ''}
                  >
                    <input
                      id="user-password"
                      type="password"
                      className={`form-control ${fieldErrors.password ? 'is-invalid' : ''}`}
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      disabled={saving}
                    />
                  </FormField>

                  <FormField label="Role" name="user-role" error={fieldErrors.role} required>
                    <select
                      id="user-role"
                      className={`form-select ${fieldErrors.role ? 'is-invalid' : ''}`}
                      value={form.role}
                      onChange={(e) => setForm({ ...form, role: e.target.value })}
                      disabled={
                        saving || (editingUser && Number(editingUser.id) === Number(currentUser?.id))
                      }
                    >
                      <option value="user">User</option>
                      <option value="admin">Admin</option>
                    </select>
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
                    {saving ? 'Saving...' : editingUser ? 'Update User' : 'Create User'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        title={Number(toggleTarget?.is_active) === 1 ? 'Deactivate User' : 'Activate User'}
        message={`Are you sure you want to ${
          Number(toggleTarget?.is_active) === 1 ? 'deactivate' : 'activate'
        } "${toggleTarget?.name}"?`}
        confirmText={Number(toggleTarget?.is_active) === 1 ? 'Deactivate' : 'Activate'}
        confirmVariant={Number(toggleTarget?.is_active) === 1 ? 'danger' : 'success'}
        loading={toggling}
        onConfirm={handleToggleConfirm}
        onCancel={() => setToggleTarget(null)}
      />
    </div>
  );
}
