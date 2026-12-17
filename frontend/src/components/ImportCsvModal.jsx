import { useState } from 'react';
import axiosClient, { extractApiError } from '../api/axiosClient';
import AlertMessage from './AlertMessage';

export default function ImportCsvModal({ open, onClose, onImported }) {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState(null);

  if (!open) return null;

  const handleClose = () => {
    if (uploading) return;
    setFile(null);
    setError('');
    setSummary(null);
    onClose();
  };

  const downloadSample = () => {
    const sample = [
      'name,country_code,phone,status',
      'Neha Kapoor,+91,9810011223,New',
      'John Carter,+1,4155550101,Interested',
    ].join('\n');

    const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'sample_leads_import.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSummary(null);

    if (!file) {
      setError('Please select a CSV file to import.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    setUploading(true);
    try {
      const res = await axiosClient.post('/leads/import', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const result = res.data?.data;
      setSummary(result);
      if (result?.inserted_count > 0 && onImported) {
        onImported();
      }
    } catch (err) {
      const parsed = extractApiError(err, 'Failed to import CSV.');
      setError(parsed.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="modal-backdrop-custom" role="dialog" aria-modal="true">
      <div className="modal-dialog modal-lg modal-dialog-centered w-100">
        <div className="modal-content shadow">
          <div className="modal-header">
            <h5 className="modal-title">Import Leads from CSV</h5>
            <button
              type="button"
              className="btn-close"
              aria-label="Close"
              disabled={uploading}
              onClick={handleClose}
            />
          </div>

          <form onSubmit={handleSubmit}>
            <div className="modal-body">
              <p className="text-muted small mb-2">
                Required CSV columns: <code>name</code>, <code>country_code</code>,{' '}
                <code>phone</code>, <code>status</code>. Duplicate phone numbers are skipped and
                reported below.
              </p>

              <div className="mb-3">
                <button
                  type="button"
                  className="btn btn-link btn-sm p-0 text-decoration-none"
                  onClick={downloadSample}
                >
                  Download Sample CSV Template
                </button>
              </div>

              <AlertMessage type="danger" message={error} onClose={() => setError('')} />

              <div className="mb-3">
                <label htmlFor="csv-file-input" className="form-label fw-medium">
                  Select CSV File
                </label>
                <input
                  id="csv-file-input"
                  type="file"
                  accept=".csv,text/csv"
                  className="form-control"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  disabled={uploading}
                />
              </div>

              {summary && (
                <div className="mt-3">
                  <div className="alert alert-info mb-3">
                    <strong>Import Summary:</strong> Processed {summary.total_rows} row(s) —{' '}
                    <span className="text-success fw-semibold">
                      {summary.inserted_count} imported
                    </span>
                    ,{' '}
                    <span className="text-danger fw-semibold">
                      {summary.failed_count} failed
                    </span>
                    .
                  </div>

                  {summary.errors?.length > 0 && (
                    <div className="table-responsive" style={{ maxHeight: '220px' }}>
                      <table className="table table-sm table-bordered mb-0">
                        <thead className="table-light">
                          <tr>
                            <th>Row</th>
                            <th>Lead</th>
                            <th>Error</th>
                          </tr>
                        </thead>
                        <tbody>
                          {summary.errors.map((errItem, idx) => (
                            <tr key={idx}>
                              <td>{errItem.row}</td>
                              <td className="small">
                                {errItem.data?.name || '—'} ({errItem.data?.country_code}{' '}
                                {errItem.data?.phone})
                              </td>
                              <td className="text-danger small">{errItem.message}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-outline-secondary"
                disabled={uploading}
                onClick={handleClose}
              >
                Close
              </button>
              <button type="submit" className="btn btn-primary" disabled={uploading}>
                {uploading ? 'Importing...' : 'Upload & Import'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
