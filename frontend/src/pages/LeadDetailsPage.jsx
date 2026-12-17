import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import axiosClient, { extractApiError } from '../api/axiosClient';
import AlertMessage from '../components/AlertMessage';
import FormField from '../components/FormField';
import StatusBadge from '../components/StatusBadge';
import { formatDate, formatDateTime } from '../utils/formatters';

export default function LeadDetailsPage() {
  const { id } = useParams();

  const [lead, setLead] = useState(null);
  const [updates, setUpdates] = useState([]);
  const [statuses, setStatuses] = useState([]);

  const [statusId, setStatusId] = useState('');
  const [message, setMessage] = useState('');
  const [nextDate, setNextDate] = useState('');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [leadRes, updatesRes, statusRes] = await Promise.all([
        axiosClient.get(`/leads/${id}`),
        axiosClient.get(`/leads/${id}/updates`),
        axiosClient.get('/statuses'),
      ]);

      const fetchedLead = leadRes.data?.data?.lead;
      setLead(fetchedLead);
      setUpdates(updatesRes.data?.data?.updates || []);
      setStatuses(statusRes.data?.data?.statuses || []);
      if (fetchedLead?.status_id) {
        setStatusId(String(fetchedLead.status_id));
      }
    } catch (err) {
      setError(extractApiError(err, 'Unable to load lead details.').message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddUpdate = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const errs = {};
    if (!statusId) errs.status_id = 'Please select a status.';
    if (!message.trim() || message.trim().length < 2) {
      errs.message = 'Follow-up note must be at least 2 characters.';
    }
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      const res = await axiosClient.post(`/leads/${id}/updates`, {
        status_id: Number(statusId),
        message: message.trim(),
        next_interaction_date: nextDate || null,
      });

      setUpdates(res.data?.data?.updates || []);
      if (res.data?.data?.lead) {
        setLead(res.data.data.lead);
      }
      setMessage('');
      setNextDate('');
      setSuccess('Follow-up update recorded.');
    } catch (err) {
      const parsed = extractApiError(err, 'Failed to add update.');
      setError(parsed.message);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" role="status" />
      </div>
    );
  }

  if (!lead) {
    return (
      <div>
        <AlertMessage type="danger" message={error || 'Lead not found.'} />
        <Link to="/leads" className="btn btn-outline-secondary btn-sm">
          Back to Leads
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h2 className="h4 fw-bold mb-0">{lead.name}</h2>
          <p className="text-muted small mb-0">
            {lead.country_code} {lead.phone}
          </p>
        </div>
        <div className="d-flex gap-2">
          <Link to={`/leads/${lead.id}/edit`} className="btn btn-outline-primary btn-sm">
            Edit Lead
          </Link>
          <Link to="/leads" className="btn btn-outline-secondary btn-sm">
            Back to Leads
          </Link>
        </div>
      </div>

      <AlertMessage type="success" message={success} onClose={() => setSuccess('')} />
      <AlertMessage type="danger" message={error} onClose={() => setError('')} />

      <div className="row g-4">
        <div className="col-12 col-lg-5">
          <div className="card mb-4">
            <div className="card-header bg-white fw-semibold">Lead Information</div>
            <div className="card-body">
              <dl className="row mb-0 small">
                <dt className="col-5 text-muted">Status</dt>
                <dd className="col-7">
                  <StatusBadge status={lead.status_name} />
                </dd>

                <dt className="col-5 text-muted">Phone</dt>
                <dd className="col-7">
                  {lead.country_code} {lead.phone}
                </dd>

                <dt className="col-5 text-muted">Created By</dt>
                <dd className="col-7">{lead.creator_name || '—'}</dd>

                <dt className="col-5 text-muted">Created At</dt>
                <dd className="col-7">{formatDateTime(lead.created_at)}</dd>

                <dt className="col-5 text-muted">Last Updated</dt>
                <dd className="col-7 mb-0">{formatDateTime(lead.updated_at)}</dd>
              </dl>
            </div>
          </div>

          <div className="card">
            <div className="card-header bg-white fw-semibold">Add Follow-up Update</div>
            <div className="card-body">
              <form onSubmit={handleAddUpdate} noValidate>
                <FormField label="Status" name="status_id" error={fieldErrors.status_id} required>
                  <select
                    id="status_id"
                    className={`form-select ${fieldErrors.status_id ? 'is-invalid' : ''}`}
                    value={statusId}
                    onChange={(e) => setStatusId(e.target.value)}
                    disabled={submitting}
                  >
                    <option value="">Select status...</option>
                    {statuses.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name}
                      </option>
                    ))}
                  </select>
                </FormField>

                <FormField label="Follow-up Note" name="message" error={fieldErrors.message} required>
                  <textarea
                    id="message"
                    rows={3}
                    className={`form-control ${fieldErrors.message ? 'is-invalid' : ''}`}
                    placeholder="Summarize the call, email, or next step..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    disabled={submitting}
                  />
                </FormField>

                <FormField
                  label="Next Interaction Date"
                  name="next_interaction_date"
                  error={fieldErrors.next_interaction_date}
                  helpText="Optional reminder date for upcoming follow-ups."
                >
                  <input
                    id="next_interaction_date"
                    type="date"
                    className={`form-control ${
                      fieldErrors.next_interaction_date ? 'is-invalid' : ''
                    }`}
                    value={nextDate}
                    onChange={(e) => setNextDate(e.target.value)}
                    disabled={submitting}
                  />
                </FormField>

                <button type="submit" className="btn btn-primary w-100" disabled={submitting}>
                  {submitting ? 'Saving Update...' : 'Save Follow-up Update'}
                </button>
              </form>
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-7">
          <div className="card">
            <div className="card-header bg-white d-flex justify-content-between align-items-center">
              <span className="fw-semibold">Follow-up History (Immutable)</span>
              <span className="badge bg-light text-dark border">{updates.length} entries</span>
            </div>
            <div className="card-body">
              {updates.length === 0 ? (
                <div className="text-center py-4 text-muted small">
                  No follow-up history recorded yet. Add the first update on the left.
                </div>
              ) : (
                <div className="d-flex flex-column gap-3">
                  {updates.map((u) => (
                    <div key={u.id} className="border rounded p-3 bg-light bg-opacity-50">
                      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                        <div className="d-flex align-items-center gap-2">
                          <StatusBadge status={u.status_name} />
                          <span className="small fw-semibold">{u.created_by_name}</span>
                        </div>
                        <span className="small text-muted">{formatDateTime(u.created_at)}</span>
                      </div>

                      <p className="mb-2">{u.message}</p>

                      {u.next_interaction_date && (
                        <div className="small text-primary fw-medium">
                          Next Follow-up: {formatDate(u.next_interaction_date)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
