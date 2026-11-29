import React, { useState, useEffect } from 'react';
import { donorAPI, emergencyBoardAPI } from '../../services/api';
import { EmergencyCard } from '../../components/EmergencyCard';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { Link } from 'react-router-dom';
import { Heart, Activity, Calendar, ShieldCheck, ArrowRight, Sparkles } from 'lucide-react';

export const DonorDashboard = () => {
  const [profile, setProfile] = useState(null);
  const [eligibility, setEligibility] = useState(null);
  const [compatibleRequests, setCompatibleRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      const [profRes, eligRes, reqRes] = await Promise.all([
        donorAPI.getProfile(),
        donorAPI.getEligibility(),
        donorAPI.getCompatibleRequests()
      ]);
      setProfile(profRes.data);
      setEligibility(eligRes.data);
      setCompatibleRequests(reqRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) return <LoadingSpinner text="Loading donor dashboard..." />;

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '14px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.8rem', color: '#0F172A' }}>
            Welcome back, <strong>{profile?.name}</strong>! 👋
          </h2>
          <p style={{ margin: '4px 0 0 0', color: '#64748B' }}>
            Registered Volunteer Blood Donor • {profile?.city} {profile?.area && `(${profile.area})`}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <Link
            to="/donor/eligibility"
            style={{
              padding: '9px 16px',
              backgroundColor: '#FFFFFF',
              border: '1px solid #CBD5E1',
              borderRadius: '8px',
              color: '#334155',
              fontWeight: 600,
              textDecoration: 'none',
              fontSize: '0.85rem'
            }}
          >
            Check Eligibility
          </Link>
          <Link
            to="/donor/history"
            style={{
              padding: '9px 16px',
              backgroundColor: '#DC2626',
              border: 'none',
              borderRadius: '8px',
              color: '#FFFFFF',
              fontWeight: 700,
              textDecoration: 'none',
              fontSize: '0.85rem'
            }}
          >
            Donation History
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '18px', marginBottom: '32px' }}>
        <div style={{ backgroundColor: '#FFFFFF', padding: '20px', borderRadius: '14px', border: '1px solid #E2E8F0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Blood Group</div>
          <div style={{ fontSize: '2.4rem', fontWeight: 900, color: '#DC2626', marginTop: '4px' }}>🩸 {profile?.blood_group}</div>
          <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '4px' }}>Registered Donor Type</div>
        </div>

        <div style={{ backgroundColor: '#FFFFFF', padding: '20px', borderRadius: '14px', border: '1px solid #E2E8F0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Donation Status</div>
          <div style={{ fontSize: '1.3rem', fontWeight: 800, color: eligibility?.eligible ? '#16A34A' : '#DC2626', marginTop: '10px' }}>
            {eligibility?.eligible ? '🟢 Eligible to Donate' : '⏳ In Waiting Period'}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '4px' }}>
            {eligibility?.eligible ? 'Ready to respond' : `Next: ${eligibility?.next_eligible_date}`}
          </div>
        </div>

        <div style={{ backgroundColor: '#FFFFFF', padding: '20px', borderRadius: '14px', border: '1px solid #E2E8F0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Last Donation Date</div>
          <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#0F172A', marginTop: '10px' }}>
            {profile?.last_donation ? `📅 ${profile.last_donation}` : 'No previous donation'}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '4px' }}>
            {profile?.last_donation ? `${eligibility?.days_since || 0} days ago` : 'First-time lifesaver'}
          </div>
        </div>

        <div style={{ backgroundColor: '#FFFFFF', padding: '20px', borderRadius: '14px', border: '1px solid #E2E8F0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Availability</div>
          <div style={{ fontSize: '1.25rem', fontWeight: 800, color: profile?.availability === 'AVAILABLE' ? '#16A34A' : '#64748B', marginTop: '10px' }}>
            {profile?.availability === 'AVAILABLE' ? '✅ Available' : '⏸️ Busy'}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '4px' }}>
            <Link to="/donor/profile" style={{ color: '#DC2626', textDecoration: 'none', fontWeight: 600 }}>Update profile →</Link>
          </div>
        </div>
      </div>

      {/* Compatible Emergency Requirements */}
      <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ margin: 0, color: '#0F172A', fontSize: '1.3rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Sparkles size={20} color="#DC2626" /> Compatible Blood Requirements ({compatibleRequests.length})
        </h3>
        <Link to="/" style={{ color: '#DC2626', fontWeight: 600, textDecoration: 'none', fontSize: '0.9rem' }}>
          View Full Live Board →
        </Link>
      </div>

      {compatibleRequests.length === 0 ? (
        <div style={{ backgroundColor: '#FFFFFF', padding: '40px', textAlign: 'center', borderRadius: '14px', border: '1px solid #E2E8F0' }}>
          <p style={{ margin: 0, color: '#64748B', fontSize: '1rem' }}>
            ✨ No emergency blood requests currently matching your blood group ({profile?.blood_group}). Thank you for staying on standby!
          </p>
        </div>
      ) : (
        compatibleRequests.map((req) => (
          <EmergencyCard key={req.id} request={req} onResponded={loadData} />
        ))
      )}
    </div>
  );
};

export default DonorDashboard;
