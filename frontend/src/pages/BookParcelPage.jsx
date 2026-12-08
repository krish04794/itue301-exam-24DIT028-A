import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);

  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [serviceType, setServiceType] = useState('standard');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedTrackingId, setBookedTrackingId] = useState('');

  useEffect(() => {
    const fetchHubs = async () => {
      try {
        const res = await fetch(`${API_URL}/hubs`);
        const data = await res.json();
        if (res.ok && Array.isArray(data.data)) {
          setHubs(data.data);
          const firstOperational = data.data.find((h) => h.isOperational);
          if (firstOperational) {
            setOriginHubId(firstOperational._id);
          }
        }
      } catch {
        setError('Unable to load dispatch hubs.');
      } finally {
        setHubsLoading(false);
      }
    };

    fetchHubs();
  }, []);

  // Derived directly during render from controlled input state
  const parsedWeight = parseFloat(weightKg);
  const hasValidWeight = !Number.isNaN(parsedWeight) && parsedWeight > 0;
  const baseCharge = hasValidWeight ? 50 + 20 * parsedWeight : 0;
  const estimatedCharge = hasValidWeight
    ? Math.round(baseCharge * (serviceType === 'express' ? 1.5 : 1))
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedTrackingId('');
    setSubmitting(true);

    try {
      const res = await fetch(`${API_URL}/parcels`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          originHubId,
          destinationCity: destinationCity.trim(),
          weightKg: Number(weightKg),
          serviceType,
        }),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to book parcel.');
      }

      setBookedTrackingId(data.data.trackingId);
      setDestinationCity('');
      setWeightKg('');
    } catch (err) {
      setError(err.message || 'Booking failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Book a Parcel</h1>
          <p className="page-subtitle">
            Select an operational dispatch hub and get an instant shipping quote.
          </p>
        </div>
      </div>

      <div className="book-grid">
        <div className="card">
          {error && <div className="alert alert-error">{error}</div>}
          {bookedTrackingId && (
            <div className="alert alert-success">
              Parcel booked successfully! Tracking ID:{' '}
              <strong style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                {bookedTrackingId}
              </strong>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="originHub">Origin Dispatch Hub</label>
              <select
                id="originHub"
                className="form-control"
                value={originHubId}
                onChange={(e) => setOriginHubId(e.target.value)}
                disabled={hubsLoading}
                required
              >
                <option value="">-- Select origin hub --</option>
                {hubs.map((hub) => (
                  <option key={hub._id} value={hub._id}>
                    {hub.name} ({hub.city} - {hub.pincode})
                    {!hub.isOperational ? ' [Non-Operational]' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="destinationCity">Destination City</label>
              <input
                id="destinationCity"
                type="text"
                className="form-control"
                value={destinationCity}
                onChange={(e) => setDestinationCity(e.target.value)}
                placeholder="e.g. Mumbai"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="weightKg">Parcel Weight (kg)</label>
              <input
                id="weightKg"
                type="number"
                step="0.1"
                min="0.1"
                max="30"
                className="form-control"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                placeholder="Enter weight between 0.1 and 30 kg"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="serviceType">Service Speed</label>
              <select
                id="serviceType"
                className="form-control"
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
              >
                <option value="standard">Standard Delivery (₹50 + ₹20/kg)</option>
                <option value="express">Express Priority (1.5× fast-track)</option>
              </select>
            </div>

            <div className="estimate-box">
              <span>Estimated charge: ₹{estimatedCharge}</span>
              <span className={serviceType === 'express' ? 'express-tag' : 'role-chip'}>
                {serviceType === 'express' ? 'EXPRESS 1.5×' : 'STANDARD'}
              </span>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%' }}
              disabled={submitting || hubsLoading}
            >
              {submitting ? 'Booking Parcel...' : 'Confirm & Generate Tracking ID'}
            </button>
          </form>
        </div>

        <aside className="fare-breakdown">
          <h3 style={{ marginTop: 0, marginBottom: '0.75rem', fontSize: '1.05rem' }}>
            Fare Summary
          </h3>
          <div className="fare-row">
            <span>Base Handling Fee</span>
            <span>₹{hasValidWeight ? 50 : 0}</span>
          </div>
          <div className="fare-row">
            <span>Weight ({hasValidWeight ? parsedWeight : 0} kg × ₹20)</span>
            <span>₹{hasValidWeight ? Math.round(20 * parsedWeight) : 0}</span>
          </div>
          <div className="fare-row">
            <span>Service Multiplier</span>
            <span>{serviceType === 'express' ? '1.5× (Express)' : '1.0× (Standard)'}</span>
          </div>
          <div className="fare-total">
            <span>Total Estimate</span>
            <span>₹{estimatedCharge}</span>
          </div>
          <p style={{ marginTop: '1rem', marginBottom: 0, fontSize: '0.8rem', color: 'var(--muted)' }}>
            Final charges are verified server-side upon booking confirmation. Non-operational
            hubs are automatically blocked from dispatch.
          </p>
        </aside>
      </div>
    </div>
  );
}
