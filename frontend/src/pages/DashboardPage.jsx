import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosClient, { extractApiError } from '../api/axiosClient';
import AlertMessage from '../components/AlertMessage';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { formatDate, formatDateTime } from '../utils/formatters';

export default function DashboardPage() {
  const { isAdmin } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axiosClient.get('/dashboard');
      setData(res.data?.data || null);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load dashboard.').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" role="status" />
        <p className="text-muted mt-2 small">Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h2 className="h4 fw-bold mb-0">Dashboard</h2>
          <p className="text-muted small mb-0">
            {isAdmin ? 'Overview across all team leads' : 'Overview of your assigned leads'}
          </p>
        </div>
        <Link to="/leads/new" className="btn btn-primary btn-sm">
          + Add Lead
        </Link>
      </div>

      <AlertMessage type="danger" message={error} onClose={() => setError('')} />

      {data && (
        <>
          <div className="row g-3 mb-4">
            <div className="col-12 col-sm-6 col-lg-3">
              <div className="card h-100 border-primary border-opacity-25">
                <div className="card-body">
                  <div className="text-muted small text-uppercase fw-semibold">Total Leads</div>
                  <div className="display-6 fw-bold text-primary mt-1">{data.total_leads}</div>
                </div>
              </div>
            </div>

            {data.status_counts?.map((st) => (
              <div key={st.status_id} className="col-6 col-sm-4 col-lg-3">
                <div className="card h-100">
                  <div className="card-body d-flex flex-column justify-content-between">
                    <div className="d-flex justify-content-between align-items-center">
                      <StatusBadge status={st.status_name} />
                      {!st.is_active && <span className="text-muted small">Inactive</span>}
                    </div>
                    <div className="h3 fw-bold mt-2 mb-0">{st.total}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="row g-4">
            <div className="col-12 col-lg-6">
              <div className="card h-100">
                <div className="card-header bg-white fw-semibold">Upcoming Follow-ups</div>
                <div className="card-body p-0">
                  {data.upcoming_follow_ups?.length === 0 ? (
                    <div className="p-4 text-center text-muted small">
                      No upcoming follow-ups scheduled.
                    </div>
                  ) : (
                    <div className="list-group list-group-flush">
                      {data.upcoming_follow_ups.map((item) => (
                        <Link
                          key={item.id}
                          to={`/leads/${item.lead_id}`}
                          className="list-group-item list-group-item-action"
                        >
                          <div className="d-flex justify-content-between align-items-start gap-2">
                            <div>
                              <div className="fw-semibold">{item.lead_name}</div>
                              <div className="small text-muted">
                                {item.country_code} {item.phone} ·{' '}
                                <StatusBadge status={item.status_name} />
                              </div>
                              <div className="small text-secondary mt-1">{item.message}</div>
                            </div>
                            <span className="badge bg-light text-dark border text-nowrap">
                              {formatDate(item.next_interaction_date)}
                            </span>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="col-12 col-lg-6">
              <div className="card h-100">
                <div className="card-header bg-white d-flex justify-content-between align-items-center">
                  <span className="fw-semibold">Recent Leads</span>
                  <Link to="/leads" className="btn btn-link btn-sm p-0 text-decoration-none">
                    View All
                  </Link>
                </div>
                <div className="card-body p-0">
                  {data.recent_leads?.length === 0 ? (
                    <div className="p-4 text-center text-muted small">No leads created yet.</div>
                  ) : (
                    <div className="table-responsive">
                      <table className="table table-hover align-middle mb-0">
                        <thead className="table-light">
                          <tr>
                            <th>Lead</th>
                            <th>Status</th>
                            {isAdmin && <th>Creator</th>}
                            <th>Updated</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.recent_leads.map((lead) => (
                            <tr key={lead.id}>
                              <td>
                                <Link
                                  to={`/leads/${lead.id}`}
                                  className="fw-semibold text-decoration-none"
                                >
                                  {lead.name}
                                </Link>
                                <div className="small text-muted">
                                  {lead.country_code} {lead.phone}
                                </div>
                              </td>
                              <td>
                                <StatusBadge status={lead.status_name} />
                              </td>
                              {isAdmin && <td className="small">{lead.creator_name}</td>}
                              <td className="small text-muted">
                                {formatDateTime(lead.updated_at)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
