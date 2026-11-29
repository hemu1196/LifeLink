import React, { useState } from 'react';
import { Heart, Activity, Clock, ShieldCheck, CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

export const DonorAwarenessSection = () => {
  // Quick eligibility self-check state
  const [age, setAge] = useState('');
  const [weight, setWeight] = useState('');
  const [lastDonationDays, setLastDonationDays] = useState('');
  const [checkResult, setCheckResult] = useState(null);

  const handleQuickCheck = (e) => {
    e.preventDefault();
    const numAge = parseInt(age, 10);
    const numWeight = parseFloat(weight);
    const numDays = lastDonationDays ? parseInt(lastDonationDays, 10) : 999;

    const reasons = [];
    if (isNaN(numAge) || numAge < 18 || numAge > 65) {
      reasons.push('Age must be between 18 and 65 years');
    }
    if (isNaN(numWeight) || numWeight < 50) {
      reasons.push('Weight must be at least 50 kg (110 lbs)');
    }
    if (numDays < 90) {
      reasons.push(`Minimum 90 days required since last whole blood donation (${90 - numDays} days remaining)`);
    }

    if (reasons.length === 0) {
      setCheckResult({
        eligible: true,
        message: 'You meet standard preliminary donor eligibility requirements! Register today to save up to 3 lives per donation.'
      });
    } else {
      setCheckResult({
        eligible: false,
        reasons
      });
    }
  };

  return (
    <div style={{ marginTop: '40px', marginBottom: '40px' }}>
      {/* Section Header */}
      <div style={{ textAlign: 'center', marginBottom: '30px' }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          backgroundColor: '#FEE2E2',
          color: '#DC2626',
          padding: '6px 14px',
          borderRadius: '9999px',
          fontWeight: 700,
          fontSize: '0.85rem',
          marginBottom: '10px'
        }}>
          <Heart size={16} fill="#DC2626" /> DONOR AWARENESS & EDUCATION
        </div>
        <h2 style={{ fontSize: '2rem', fontWeight: 800, color: '#0F172A', margin: '0 0 10px 0' }}>
          Understanding Blood Compatibility & Donation
        </h2>
        <p style={{ color: '#64748B', maxWidth: '650px', margin: '0 auto', fontSize: '1rem', lineHeight: 1.5 }}>
          A single blood donation can be separated into red cells, platelets, and plasma to rescue trauma patients, cancer patients, and neonates.
        </p>
        <p style={{ color: '#94A3B8', maxWidth: '650px', margin: '8px auto 0 auto', fontSize: '0.85rem', fontStyle: 'italic' }}>
          * Educational screening reference. Final donor eligibility and transfusion compatibility must be determined by qualified medical professionals.
        </p>
      </div>

      {/* Grid of 3 Knowledge Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '20px',
        marginBottom: '30px'
      }}>
        {/* Card 1: Universal Rules */}
        <div style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          padding: '24px',
          border: '1px solid #E2E8F0',
          boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <div style={{ backgroundColor: '#FEF2F2', padding: '10px', borderRadius: '12px', color: '#DC2626' }}>
              <Activity size={24} />
            </div>
            <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: '#0F172A' }}>
              Universal Biological Donors
            </h3>
          </div>
          <div style={{ fontSize: '0.9rem', color: '#475569', lineHeight: 1.6 }}>
            <div style={{ marginBottom: '12px', padding: '10px', backgroundColor: '#F8FAFC', borderRadius: '8px' }}>
              <strong style={{ color: '#DC2626' }}>O Negative (O-)</strong> is the universal red blood cell donor. It carries no A, B, or Rh antigens and is vital for emergency trauma resuscitation when patient blood type is unknown.
            </div>
            <div style={{ padding: '10px', backgroundColor: '#F8FAFC', borderRadius: '8px' }}>
              <strong style={{ color: '#0284C7' }}>AB Positive (AB+)</strong> is the universal plasma donor and universal red cell recipient. AB plasma can be safely administered to any patient regardless of their ABO blood type.
            </div>
          </div>
        </div>

        {/* Card 2: Component Lifecycles */}
        <div style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          padding: '24px',
          border: '1px solid #E2E8F0',
          boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <div style={{ backgroundColor: '#EFF6FF', padding: '10px', borderRadius: '12px', color: '#2563EB' }}>
              <Clock size={24} />
            </div>
            <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: '#0F172A' }}>
              Recovery & Intervals
            </h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.85rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', backgroundColor: '#F8FAFC', borderRadius: '8px' }}>
              <span style={{ fontWeight: 600, color: '#1E293B' }}>Whole Blood</span>
              <span style={{ fontWeight: 700, color: '#DC2626' }}>Every 90 Days</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', backgroundColor: '#F8FAFC', borderRadius: '8px' }}>
              <span style={{ fontWeight: 600, color: '#1E293B' }}>Platelets (Apheresis)</span>
              <span style={{ fontWeight: 700, color: '#D97706' }}>Every 7 Days</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', backgroundColor: '#F8FAFC', borderRadius: '8px' }}>
              <span style={{ fontWeight: 600, color: '#1E293B' }}>Plasma (Apheresis)</span>
              <span style={{ fontWeight: 700, color: '#2563EB' }}>Every 28 Days</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', backgroundColor: '#F8FAFC', borderRadius: '8px' }}>
              <span style={{ fontWeight: 600, color: '#1E293B' }}>Double Red Cells</span>
              <span style={{ fontWeight: 700, color: '#7C3AED' }}>Every 112 Days</span>
            </div>
          </div>
        </div>

        {/* Card 3: Interactive Quick Self-Check */}
        <div style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          padding: '24px',
          border: '1px solid #E2E8F0',
          boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
            <div style={{ backgroundColor: '#F0FDF4', padding: '10px', borderRadius: '12px', color: '#16A34A' }}>
              <Sparkles size={24} />
            </div>
            <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: '#0F172A' }}>
              Quick Eligibility Self-Check
            </h3>
          </div>

          <form onSubmit={handleQuickCheck} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="number"
                placeholder="Age (18-65)"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                style={{ flex: 1, padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                required
              />
              <input
                type="number"
                placeholder="Weight (kg)"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                style={{ flex: 1, padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
                required
              />
            </div>
            <input
              type="number"
              placeholder="Days since last donation (leave blank if first time)"
              value={lastDonationDays}
              onChange={(e) => setLastDonationDays(e.target.value)}
              style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.85rem' }}
            />
            <button
              type="submit"
              style={{
                backgroundColor: '#16A34A',
                color: 'white',
                border: 'none',
                padding: '9px 12px',
                borderRadius: '8px',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer'
              }}
            >
              Verify Eligibility
            </button>
          </form>

          {checkResult && (
            <div style={{
              marginTop: '12px',
              padding: '10px 12px',
              borderRadius: '8px',
              fontSize: '0.8rem',
              backgroundColor: checkResult.eligible ? '#F0FDF4' : '#FEF2F2',
              border: checkResult.eligible ? '1px solid #BBF7D0' : '1px solid #FECACA',
              color: checkResult.eligible ? '#166534' : '#991B1B'
            }}>
              {checkResult.eligible ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <CheckCircle2 size={16} />
                  <span>{checkResult.message}</span>
                </div>
              ) : (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, marginBottom: '4px' }}>
                    <AlertCircle size={16} /> Needs Attention:
                  </div>
                  <ul style={{ margin: 0, paddingLeft: '18px' }}>
                    {checkResult.reasons.map((r, i) => <li key={i}>{r}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
