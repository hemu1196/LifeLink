import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AlertCircle, CheckCircle, ShieldCheck } from 'lucide-react';

const extractErrorMessage = (err) => {
  if (!err.response) {
    if (err.message && (err.message.includes('Network Error') || err.message.includes('CORS'))) {
      return 'Unable to reach the LifeLink backend service. Please check network connectivity or backend availability.';
    }
    return err.message || 'Network connection failed. Please check your internet connection.';
  }
  const detail = err.response.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    return detail.map((d) => d.msg || d.message || JSON.stringify(d)).join(', ');
  }
  if (typeof detail === 'object' && detail !== null) {
    return detail.message || JSON.stringify(detail);
  }
  return 'Registration failed. Please check your input fields and try again.';
};

export const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState('donor');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    blood_group: 'O+',
    phone: '',
    city: '',
    area: '',
    license_number: '',
    hospital_type: 'General',
    address: '',
    contact_person: '',
    emergency_contact: ''
  });
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (!formData.name || !formData.phone || !formData.city) {
      setError('Please provide your name, phone number, and city.');
      return;
    }
    if ((role === 'hospital' || role === 'blood_bank') && !formData.license_number) {
      setError('Official license or registration number is required for organizations.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const payload = { ...formData, role };
      await register(payload);
      const roleLabel = role === 'donor' ? 'Volunteer Donor' : role === 'hospital' ? 'Hospital' : 'Blood Bank';
      navigate('/login', {
        state: {
          successMessage: `Registration successful as ${roleLabel}! Please sign in to access your portal.`,
          prefillEmail: formData.email,
          prefillRole: role
        }
      });
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '720px', margin: '30px auto', padding: '0 20px' }}>
      <div style={{ textAlign: 'center', marginBottom: '24px' }}>
        <h1 style={{ color: '#DC2626', fontSize: '2.2rem', margin: 0, fontWeight: 800 }}>🩸 Join LifeLink</h1>
        <p style={{ color: '#64748B', margin: '6px 0 0 0', fontSize: '1.05rem' }}>
          Smart Blood Donor, Hospital & Emergency Blood Management System
        </p>
      </div>

      <div style={{
        backgroundColor: '#FFFFFF',
        padding: '30px',
        borderRadius: '16px',
        border: '1px solid #E2E8F0',
        boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)'
      }}>
        <div style={{ marginBottom: '24px' }}>
          <label style={{ fontWeight: 700, fontSize: '0.9rem', display: 'block', marginBottom: '10px', color: '#1E293B' }}>
            Select Account Role:
          </label>
          <div style={{ display: 'flex', gap: '10px' }}>
            {[
              { id: 'donor', label: '👤 Volunteer Donor' },
              { id: 'hospital', label: '🏥 Hospital Portal' },
              { id: 'blood_bank', label: '🩸 Blood Bank' }
            ].map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRole(r.id)}
                style={{
                  flex: 1,
                  padding: '12px 8px',
                  borderRadius: '10px',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  border: role === r.id ? '2px solid #DC2626' : '1px solid #CBD5E1',
                  backgroundColor: role === r.id ? '#FEF2F2' : '#FFFFFF',
                  color: role === r.id ? '#DC2626' : '#475569',
                  transition: 'all 0.15s ease'
                }}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {role !== 'donor' && (
          <div style={{
            padding: '12px 16px',
            backgroundColor: '#EFF6FF',
            border: '1px solid #BFDBFE',
            color: '#1E40AF',
            borderRadius: '10px',
            marginBottom: '20px',
            fontSize: '0.85rem',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <ShieldCheck size={18} />
            <span>
              <strong>Notice:</strong> Organization accounts are created in <code>PENDING</code> status and require administrator license verification before publishing emergency requests.
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '18px' }}>
            <div>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: '#334155' }}>
                Official Email Address *
              </label>
              <input
                type="email"
                name="email"
                required
                placeholder="name@example.com"
                value={formData.email}
                onChange={handleChange}
                style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: '#334155' }}>
                Secure Password (min 8 chars) *
              </label>
              <input
                type="password"
                name="password"
                required
                minLength={8}
                placeholder="••••••••"
                value={formData.password}
                onChange={handleChange}
                style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: '#334155' }}>
                {role === 'donor' ? 'Full Name *' : role === 'hospital' ? 'Hospital Official Name *' : 'Blood Bank Name *'}
              </label>
              <input
                type="text"
                name="name"
                required
                placeholder={role === 'donor' ? 'e.g. Rahul Sharma' : 'e.g. City General Hospital'}
                value={formData.name}
                onChange={handleChange}
                style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: '#334155' }}>
                Phone Number *
              </label>
              <input
                type="text"
                name="phone"
                required
                placeholder="+91-9876543210"
                value={formData.phone}
                onChange={handleChange}
                style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
              />
            </div>

            {role === 'donor' && (
              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: '#334155' }}>
                  Blood Group *
                </label>
                <select
                  name="blood_group"
                  value={formData.blood_group}
                  onChange={handleChange}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
                >
                  {['O-', 'O+', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map(bg => <option key={bg} value={bg}>{bg}</option>)}
                </select>
              </div>
            )}

            {(role === 'hospital' || role === 'blood_bank') && (
              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: '#334155' }}>
                  License / Registration Number *
                </label>
                <input
                  type="text"
                  name="license_number"
                  required
                  placeholder="e.g. MED-TN-88219"
                  value={formData.license_number}
                  onChange={handleChange}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
                />
              </div>
            )}

            {role === 'hospital' && (
              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: '#334155' }}>
                  Hospital Type
                </label>
                <select
                  name="hospital_type"
                  value={formData.hospital_type}
                  onChange={handleChange}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
                >
                  <option value="General">General Hospital</option>
                  <option value="Multispecialty">Multispecialty Center</option>
                  <option value="Government">Government / Public Hospital</option>
                  <option value="Private">Private Clinic / Trust</option>
                </select>
              </div>
            )}

            <div>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: '#334155' }}>
                City *
              </label>
              <input
                type="text"
                name="city"
                required
                placeholder="e.g. Coimbatore"
                value={formData.city}
                onChange={handleChange}
                style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: '#334155' }}>
                Area / Locality
              </label>
              <input
                type="text"
                name="area"
                placeholder="e.g. RS Puram, Gandhipuram"
                value={formData.area}
                onChange={handleChange}
                style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
              />
            </div>

            {role !== 'donor' && (
              <div>
                <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: '#334155' }}>
                  Contact Person / Officer
                </label>
                <input
                  type="text"
                  name="contact_person"
                  placeholder="e.g. Dr. Ramesh Kumar"
                  value={formData.contact_person}
                  onChange={handleChange}
                  style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
                />
              </div>
            )}
          </div>

          {error && (
            <div style={{
              marginTop: '18px',
              padding: '12px',
              backgroundColor: '#FEF2F2',
              border: '1px solid #FCA5A5',
              color: '#991B1B',
              borderRadius: '8px',
              fontSize: '0.9rem',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <AlertCircle size={18} /> {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            style={{
              width: '100%',
              backgroundColor: '#DC2626',
              color: 'white',
              border: 'none',
              padding: '13px',
              borderRadius: '9px',
              fontWeight: 700,
              fontSize: '1rem',
              cursor: 'pointer',
              marginTop: '24px',
              transition: 'background-color 0.2s'
            }}
          >
            {submitting ? 'Creating Account...' : 'Complete Registration'}
          </button>
        </form>

        <p style={{ textAlign: 'center', margin: '20px 0 0 0', fontSize: '0.9rem', color: '#64748B' }}>
          Already have an account? <Link to="/login" style={{ color: '#DC2626', fontWeight: 700, textDecoration: 'none' }}>Sign In</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
