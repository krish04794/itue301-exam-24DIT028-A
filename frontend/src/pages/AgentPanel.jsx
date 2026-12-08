import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';
const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

const STATUS_BADGE = {
  booked: { bg: '#dbeafe', color: '#1d4ed8' },
  'in-transit': { bg: '#ffedd5', color: '#c2410c' },
  'out-for-delivery': { bg: '#f3e8ff', color: '#7e22ce' },
  delivered: { bg: '#dcfce7', color: '#15803d' },
  cancelled: { bg: '#f1f5f9', color: '#475569' },
};

export default function AgentPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const loadAgentData = async () => {
      setLoading(true);
      try {
        const [parcelsRes, hubsRes] = await Promise.all([
          fetch(`${API_URL}/parcels`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
          fetch(`${API_URL}/hubs`),
        ]);

        if (parcelsRes.status === 401) {
          logout();
          navigate('/');
          return;
        }

        const parcelsData = await parcelsRes.json();
        const hubsData = await hubsRes.json();
        if (parcelsRes.ok) setParcels(parcelsData.data || []);
        if (hubsRes.ok) setHubs(hubsData.data || []);
      } catch {
        setError('Unable to load agent operations data.');
      } finally {
        setLoading(false);
      }
    };

    loadAgentData();
  }, [token, logout, navigate]);

  const handleAdvanceStatus = async (parcel) => {
    setMessage('');
    setError('');
    const idx = FLOW.indexOf(parcel.status);
    if (idx === -1 || idx >= FLOW.length - 1) return;
    const nextStatus = FLOW[idx + 1];

    try {
      const res = await fetch(`${API_URL}/parcels/${parcel._id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Status update failed.');
      }

      setParcels((prev) =>
        prev.map((p) => (p._id === parcel._id ? { ...p, status: data.data.status } : p))
      );
      setMessage(`Updated ${parcel.trackingId} to "${nextStatus}".`);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleHub = async (hubId) => {
    setMessage('');
    setError('');
    try {
      const res = await fetch(`${API_URL}/hubs/${hubId}`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Hub toggle failed.');
      }
      setHubs((prev) => prev.map((h) => (h._id === hubId ? data.data : h)));
      setMessage(data.message);
    } catch (err) {
      setError(err.message);
    }
  };

  const operationalHubs = hubs.filter((h) => h.isOperational).length;
  const activeParcels = parcels.filter(
    (p) => p.status !== 'delivered' && p.status !== 'cancelled'
  ).length;

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Agent Operations Panel</h1>
          <p className="page-subtitle">
            Advance parcel delivery stages and manage regional hub availability.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {loading ? (
        <div className="loading-box">Loading agent operations…</div>
      ) : (
        <>
          <div className="kpi-strip">
            <div className="kpi-card">
              <div className="kpi-label">Total Parcels</div>
              <div className="kpi-value">{parcels.length}</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Active Shipments</div>
              <div className="kpi-value" style={{ color: '#2563eb' }}>
                {activeParcels}
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">Operational Hubs</div>
              <div className="kpi-value" style={{ color: '#16a34a' }}>
                {operationalHubs} / {hubs.length}
              </div>
            </div>
          </div>

          <div className="card" style={{ marginBottom: '1.5rem', padding: '1.25rem' }}>
            <h2 style={{ marginTop: 0, marginBottom: '1rem', fontSize: '1.1rem', fontWeight: 700 }}>
              Parcel Status Updates
            </h2>
            {parcels.length === 0 ? (
              <p style={{ color: 'var(--muted)' }}>No parcels available for status update.</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="agent-table">
                  <thead>
                    <tr>
                      <th>Tracking ID</th>
                      <th>Destination</th>
                      <th>Service</th>
                      <th>Current Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parcels.map((parcel) => {
                      const idx = FLOW.indexOf(parcel.status);
                      const nextStatus = idx !== -1 && idx < FLOW.length - 1 ? FLOW[idx + 1] : null;
                      const badge = STATUS_BADGE[parcel.status] || STATUS_BADGE.cancelled;
                      return (
                        <tr key={parcel._id}>
                          <td style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 600 }}>
                            {parcel.trackingId}
                          </td>
                          <td>{parcel.destinationCity}</td>
                          <td style={{ textTransform: 'capitalize' }}>{parcel.serviceType}</td>
                          <td>
                            <span
                              className="status-pill"
                              style={{ backgroundColor: badge.bg, color: badge.color }}
                            >
                              {parcel.status}
                            </span>
                          </td>
                          <td>
                            {nextStatus ? (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => handleAdvanceStatus(parcel)}
                              >
                                Move to {nextStatus}
                              </button>
                            ) : (
                              <span style={{ color: 'var(--muted)', fontSize: '0.84rem' }}>
                                Final state
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card" style={{ padding: '1.25rem' }}>
            <h2 style={{ marginTop: 0, marginBottom: '1rem', fontSize: '1.1rem', fontWeight: 700 }}>
              Hub Operational Control
            </h2>
            <div style={{ overflowX: 'auto' }}>
              <table className="agent-table">
                <thead>
                  <tr>
                    <th>Hub</th>
                    <th>City</th>
                    <th>Pincode</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {hubs.map((hub) => (
                    <tr key={hub._id}>
                      <td style={{ fontWeight: 600 }}>{hub.name}</td>
                      <td>{hub.city}</td>
                      <td style={{ fontFamily: "'JetBrains Mono', monospace" }}>{hub.pincode}</td>
                      <td>
                        <span className={`hub-dot ${hub.isOperational ? 'online' : 'offline'}`} />
                        {hub.isOperational ? 'Operational' : 'Maintenance'}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => handleToggleHub(hub._id)}
                        >
                          Toggle Status
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
