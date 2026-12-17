import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { extractApiError } from '../api/axiosClient';
import AlertMessage from '../components/AlertMessage';
import FormField from '../components/FormField';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const validate = () => {
    const errs = {};
    if (!email.trim()) {
      errs.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = 'Please enter a valid email address.';
    }
    if (!password) {
      errs.password = 'Password is required.';
    }
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    const errs = validate();
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const parsed = extractApiError(err, 'Unable to sign in.');
      setErrorMessage(parsed.message);
      setFieldErrors(parsed.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  const fillCredentials = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setFieldErrors({});
    setErrorMessage('');
  };

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center py-4 px-3">
      <div className="card shadow-sm w-100" style={{ maxWidth: '430px' }}>
        <div className="card-body p-4">
          <div className="text-center mb-4">
            <h3 className="fw-bold mb-1">LeadFlow CRM</h3>
            <p className="text-muted small mb-0">Sign in to manage your leads</p>
          </div>

          <AlertMessage
            type="danger"
            message={errorMessage}
            onClose={() => setErrorMessage('')}
          />

          <form onSubmit={handleSubmit} noValidate>
            <FormField label="Email Address" name="email" error={fieldErrors.email} required>
              <input
                id="email"
                type="email"
                className={`form-control ${fieldErrors.email ? 'is-invalid' : ''}`}
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={submitting}
              />
            </FormField>

            <FormField label="Password" name="password" error={fieldErrors.password} required>
              <input
                id="password"
                type="password"
                className={`form-control ${fieldErrors.password ? 'is-invalid' : ''}`}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
              />
            </FormField>

            <button
              type="submit"
              className="btn btn-primary w-100 mt-2"
              disabled={submitting}
            >
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <hr className="my-4" />

          <div className="bg-light border rounded p-3 small">
            <div className="fw-semibold mb-2 text-muted">Demo Credentials (Password: password)</div>
            <div className="d-flex justify-content-between align-items-center mb-1">
              <span>Admin: <code>admin@example.com</code></span>
              <button
                type="button"
                className="btn btn-link btn-sm p-0"
                onClick={() => fillCredentials('admin@example.com', 'password')}
              >
                Use
              </button>
            </div>
            <div className="d-flex justify-content-between align-items-center">
              <span>User: <code>user@example.com</code></span>
              <button
                type="button"
                className="btn btn-link btn-sm p-0"
                onClick={() => fillCredentials('user@example.com', 'password')}
              >
                Use
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
