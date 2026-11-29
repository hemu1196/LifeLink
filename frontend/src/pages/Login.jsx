import React, { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { User, Building2, Droplet, Shield, AlertCircle, ShieldCheck, HeartHandshake, CheckCircle2 } from 'lucide-react';

const extractErrorMessage = (err) => {
  if (!err.response) {
    if (err.message && (err.message.includes('Network Error') || err.message.includes('CORS'))) {
      return 'Unable to reach the LifeLink backend service. Please check your network connection or CORS settings.';
    }
    return err.message || 'Connection failed. Please try again.';
  }
  const detail = err.response.data?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail)) {
    return detail.map((d) => d.msg || d.message || JSON.stringify(d)).join(', ');
  }
  if (typeof detail === 'object' && detail !== null) {
    return detail.message || JSON.stringify(detail);
  }
  return 'Authentication failed. Please verify your credentials and selected role.';
};

export const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [role, setRole] = useState(location.state?.prefillRole || 'donor');
  const [email, setEmail] = useState(location.state?.prefillEmail || '');
  const [password, setPassword] = useState('');
  const [successNotice, setSuccessNotice] = useState(location.state?.successMessage || null);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setError(null);
    setSuccessNotice(null);
    setSubmitting(true);
    try {
      const res = await login(email, password, role);
      const destination = location.state?.from?.pathname;

      if (destination) {
        navigate(destination, { replace: true });
      } else if (res.role === 'donor') {
        navigate('/donor/dashboard');
      } else if (res.role === 'hospital') {
        navigate('/hospital/dashboard');
      } else if (res.role === 'blood_bank') {
        navigate('/blood-bank/dashboard');
      } else if (res.role === 'admin') {
        navigate('/admin/dashboard');
      } else {
        navigate('/');
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '880px', margin: '40px auto', padding: '0 20px' }}>
      <div style={{ textAlign: 'center', marginBottom: '32px' }}>
        <h1 style={{ color: '#DC2626', fontSize: '2.4rem', margin: 0, fontWeight: 900 }}>🩸 Sign In to LifeLink</h1>
        <p style={{ color: '#64748B', margin: '6px 0 0 0', fontSize: '1.05rem' }}>
          Smart Blood Donor, Hospital & Emergency Blood Management System
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '30px', alignItems: 'start' }}>
        {/* Main Login Form */}
        <div style={{
          backgroundColor: '#FFFFFF',
          padding: '30px',
          borderRadius: '16px',
          border: '1px solid #E2E8F0',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)'
        }}>
          <div style={{ marginBottom: '22px' }}>
            <label style={{ display: 'block', fontWeight: 700, fontSize: '0.85rem', marginBottom: '10px', color: '#1E293B' }}>
              Select Login Portal:
            </label>
            <div style={{ display: 'flex', gap: '8px' }}>
              {[
                { id: 'donor', label: 'Donor', icon: User },
                { id: 'hospital', label: 'Hospital', icon: Building2 },
                { id: 'blood_bank', label: 'Blood Bank', icon: Droplet },
                { id: 'admin', label: 'Admin', icon: Shield },
              ].map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => { setRole(tab.id); setError(null); }}
                    style={{
                      flex: 1,
                      padding: '10px 4px',
                      borderRadius: '8px',
                      fontWeight: 700,
                      fontSize: '0.8rem',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '4px',
                      border: role === tab.id ? '2px solid #DC2626' : '1px solid #CBD5E1',
                      backgroundColor: role === tab.id ? '#FEF2F2' : '#FFFFFF',
                      color: role === tab.id ? '#DC2626' : '#64748B',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <Icon size={16} />
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: '18px' }}>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: '#334155' }}>
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
              />
            </div>

            <div style={{ marginBottom: '22px' }}>
              <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: '#334155' }}>
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
              />
            </div>

            {successNotice && (
              <div style={{
                padding: '12px 14px',
                backgroundColor: '#F0FDF4',
                border: '1px solid #BBF7D0',
                color: '#166534',
                borderRadius: '8px',
                marginBottom: '18px',
                fontSize: '0.85rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <CheckCircle2 size={18} color="#16A34A" />
                <span>{successNotice}</span>
              </div>
            )}

            {error && (
              <div style={{
                padding: '12px 14px',
                backgroundColor: '#FEF2F2',
                border: '1px solid #FCA5A5',
                color: '#991B1B',
                borderRadius: '8px',
                marginBottom: '18px',
                fontSize: '0.85rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <AlertCircle size={18} />
                <span>{error}</span>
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
                cursor: submitting ? 'not-allowed' : 'pointer',
                fontSize: '1rem',
                boxShadow: '0 2px 4px rgba(220, 38, 38, 0.25)',
                transition: 'background-color 0.15s ease'
              }}
            >
              {submitting ? 'Verifying Credentials...' : `Sign In to ${role === 'blood_bank' ? 'Blood Bank' : role.toUpperCase()}`}
            </button>
          </form>

          <p style={{ textAlign: 'center', margin: '20px 0 0 0', fontSize: '0.9rem', color: '#64748B' }}>
            New to LifeLink? <Link to="/register" style={{ color: '#DC2626', fontWeight: 700, textDecoration: 'none' }}>Register an Account</Link>
          </p>
        </div>

        {/* Security & System Info Column */}
        <div style={{
          backgroundColor: '#F8FAFC',
          padding: '26px',
          borderRadius: '16px',
          border: '1px solid #E2E8F0'
        }}>
          <h3 style={{ margin: '0 0 14px 0', color: '#0F172A', fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldCheck size={20} color="#DC2626" /> Healthcare Security Standards
          </h3>
          <p style={{ color: '#475569', fontSize: '0.85rem', lineHeight: 1.5, margin: '0 0 20px 0' }}>
            LifeLink operates under strict regulatory safeguards to ensure blood transfusion integrity and patient data privacy.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
              <CheckCircle2 size={18} color="#16A34A" style={{ marginTop: '2px', flexShrink: 0 }} />
              <div style={{ fontSize: '0.85rem', color: '#334155' }}>
                <strong>Argon2id Password Cryptography:</strong> High-memory salted password hashing adhering to OWASP enterprise standards.
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
              <CheckCircle2 size={18} color="#16A34A" style={{ marginTop: '2px', flexShrink: 0 }} />
              <div style={{ fontSize: '0.85rem', color: '#334155' }}>
                <strong>Patient Anonymization:</strong> Patient identities are anonymized via reference codes on the live public board.
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
              <CheckCircle2 size={18} color="#16A34A" style={{ marginTop: '2px', flexShrink: 0 }} />
              <div style={{ fontSize: '0.85rem', color: '#334155' }}>
                <strong>Verified Healthcare Providers:</strong> Only licensed, administrator-verified hospitals and blood banks can publish emergencies or issue blood stock.
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
              <CheckCircle2 size={18} color="#16A34A" style={{ marginTop: '2px', flexShrink: 0 }} />
              <div style={{ fontSize: '0.85rem', color: '#334155' }}>
                <strong>Audited Lifecycles:</strong> All inventory allocations and status updates are logged immutably for compliance.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
