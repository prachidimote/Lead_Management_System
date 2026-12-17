import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import axiosClient, { extractApiError } from '../api/axiosClient';
import AlertMessage from '../components/AlertMessage';
import FormField from '../components/FormField';

export default function LeadFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    country_code: '+91',
    phone: '',
    status_id: '',
  });

  const [statuses, setStatuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    const requests = [axiosClient.get('/statuses')];
    if (isEdit) {
      requests.push(axiosClient.get(`/leads/${id}`));
    }

    Promise.all(requests)
      .then(([statusRes, leadRes]) => {
        if (cancelled) return;
        const activeStatuses = statusRes.data?.data?.statuses || [];
        setStatuses(activeStatuses);

        if (isEdit && leadRes) {
          const lead = leadRes.data?.data?.lead;
          setForm({
            name: lead.name || '',
            country_code: lead.country_code || '+91',
            phone: lead.phone || '',
            status_id: String(lead.status_id || ''),
          });
        } else if (activeStatuses.length > 0) {
          setForm((prev) => ({ ...prev, status_id: String(activeStatuses[0].id) }));
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(extractApiError(err, 'Unable to load lead data.').message);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, isEdit]);

  const validate = () => {
    const errs = {};
    const name = form.name.trim();
    const countryCode = form.country_code.trim();
    const phone = form.phone.trim();

    if (!name || name.length < 2) {
      errs.name = 'Name must be at least 2 characters.';
    }
    if (!/^\+[0-9]{1,4}$/.test(countryCode)) {
      errs.country_code = 'Must start with + followed by 1 to 4 digits (e.g. +91).';
    }
    if (!/^[0-9]{6,15}$/.test(phone)) {
      errs.phone = 'Phone must contain 6 to 15 digits only.';
    }
    if (!form.status_id) {
      errs.status_id = 'Please select a status.';
    }

    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const errs = validate();
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSaving(true);
    const payload = {
      name: form.name.trim(),
      country_code: form.country_code.trim(),
      phone: form.phone.trim(),
      status_id: Number(form.status_id),
    };

    try {
      if (isEdit) {
        await axiosClient.put(`/leads/${id}`, payload);
        navigate(`/leads/${id}`, { replace: true });
      } else {
        const res = await axiosClient.post('/leads', payload);
        const createdId = res.data?.data?.lead?.id;
        navigate(createdId ? `/leads/${createdId}` : '/leads', { replace: true });
      }
    } catch (err) {
      const parsed = extractApiError(err, 'Failed to save lead.');
      setError(parsed.message);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" role="status" />
      </div>
    );
  }

  return (
    <div className="mx-auto" style={{ maxWidth: '640px' }}>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 className="h4 fw-bold mb-0">{isEdit ? 'Edit Lead' : 'Add New Lead'}</h2>
        <Link to="/leads" className="btn btn-outline-secondary btn-sm">
          Back to Leads
        </Link>
      </div>

      <AlertMessage type="danger" message={error} onClose={() => setError('')} />

      <div className="card">
        <div className="card-body p-4">
          <form onSubmit={handleSubmit} noValidate>
            <FormField label="Full Name" name="name" error={fieldErrors.name} required>
              <input
                id="name"
                type="text"
                className={`form-control ${fieldErrors.name ? 'is-invalid' : ''}`}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Aarav Sharma"
                disabled={saving}
              />
            </FormField>

            <div className="row">
              <div className="col-12 col-sm-4">
                <FormField
                  label="Country Code"
                  name="country_code"
                  error={fieldErrors.country_code}
                  required
                >
                  <input
                    id="country_code"
                    type="text"
                    className={`form-control ${fieldErrors.country_code ? 'is-invalid' : ''}`}
                    value={form.country_code}
                    onChange={(e) => setForm({ ...form, country_code: e.target.value })}
                    placeholder="+91"
                    disabled={saving}
                  />
                </FormField>
              </div>

              <div className="col-12 col-sm-8">
                <FormField label="Phone Number" name="phone" error={fieldErrors.phone} required>
                  <input
                    id="phone"
                    type="text"
                    className={`form-control ${fieldErrors.phone ? 'is-invalid' : ''}`}
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="9876543210"
                    disabled={saving}
                  />
                </FormField>
              </div>
            </div>

            <FormField label="Status" name="status_id" error={fieldErrors.status_id} required>
              <select
                id="status_id"
                className={`form-select ${fieldErrors.status_id ? 'is-invalid' : ''}`}
                value={form.status_id}
                onChange={(e) => setForm({ ...form, status_id: e.target.value })}
                disabled={saving}
              >
                <option value="">Select status...</option>
                {statuses.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                  </option>
                ))}
              </select>
            </FormField>

            <div className="d-flex justify-content-end gap-2 mt-4">
              <Link to={isEdit ? `/leads/${id}` : '/leads'} className="btn btn-outline-secondary">
                Cancel
              </Link>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : isEdit ? 'Update Lead' : 'Create Lead'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
