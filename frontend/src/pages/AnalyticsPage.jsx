import React, { useState, useEffect } from 'react';
import { analyticsAPI } from '../services/api';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { BarChart3, TrendingUp, Users, HeartHandshake, ShieldAlert, Droplets } from 'lucide-react';

export const AnalyticsPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsAPI.getSummary().then((res) => {
      setData(res.data);
      setLoading(false);
    });
  }, []);

  if (loading) return <LoadingSpinner text="Computing healthcare system metrics..." />;

  const kpis = data?.kpis || {};
  const inv = data?.inventory_distribution || [];
  const donorsDist = data?.donors_distribution || [];
  const compDist = data?.component_distribution || [];
  const priorities = data?.request_priorities || [];

  const maxInvUnits = Math.max(...inv.map(i => i.total_units), 10);
  const maxDonors = Math.max(...donorsDist.map(d => d.count), 10);

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '10px 0' }}>
      {/* Hero Header */}
      <div style={{
        background: 'linear-gradient(135deg, #0284C7 0%, #0369A1 100%)',
        color: 'white',
        padding: '32px',
        borderRadius: '16px',
        marginBottom: '26px',
        boxShadow: '0 10px 20px -5px rgba(2, 132, 199, 0.3)'
      }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', backgroundColor: 'rgba(255,255,255,0.2)', padding: '4px 12px', borderRadius: '9999px', fontSize: '0.8rem', fontWeight: 700, marginBottom: '10px' }}>
          <BarChart3 size={15} /> REAL-TIME ANALYTICS
        </div>
        <h1 style={{ margin: 0, fontSize: '2.4rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
          System Intelligence & Blood Telemetry
        </h1>
        <p style={{ margin: '8px 0 0 0', color: '#E0F2FE', fontSize: '1.05rem' }}>
          Real-time analytics tracking donor availability, hospital emergency demand, inventory balances, and fulfilled donations.
        </p>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '16px', marginBottom: '28px' }}>
        <div style={{ backgroundColor: '#FFFFFF', padding: '20px', borderRadius: '12px', border: '1px solid #E2E8F0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase' }}>Registered Donors</div>
          <div style={{ fontSize: '2.2rem', fontWeight: 900, color: '#0F172A', marginTop: '4px' }}>{kpis.total_donors || 0}</div>
          <div style={{ fontSize: '0.8rem', color: '#16A34A', fontWeight: 600, marginTop: '4px' }}>
            ● {kpis.available_donors || 0} currently available
          </div>
        </div>

        <div style={{ backgroundColor: '#FFFFFF', padding: '20px', borderRadius: '12px', border: '1px solid #E2E8F0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase' }}>Total Blood Stock</div>
          <div style={{ fontSize: '2.2rem', fontWeight: 900, color: '#DC2626', marginTop: '4px' }}>{kpis.total_inventory_units || 0} <span style={{ fontSize: '1rem', fontWeight: 600 }}>Units</span></div>
          <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '4px' }}>Across verified blood banks</div>
        </div>

        <div style={{ backgroundColor: '#FFFFFF', padding: '20px', borderRadius: '12px', border: '1px solid #E2E8F0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase' }}>Active Requirements</div>
          <div style={{ fontSize: '2.2rem', fontWeight: 900, color: '#EA580C', marginTop: '4px' }}>{kpis.active_requests || 0}</div>
          <div style={{ fontSize: '0.8rem', color: '#DC2626', fontWeight: 600, marginTop: '4px' }}>
            ● {kpis.critical_requests || 0} critical priority
          </div>
        </div>

        <div style={{ backgroundColor: '#FFFFFF', padding: '20px', borderRadius: '12px', border: '1px solid #E2E8F0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase' }}>Fulfilled Requests</div>
          <div style={{ fontSize: '2.2rem', fontWeight: 900, color: '#16A34A', marginTop: '4px' }}>{kpis.fulfilled_requests || 0}</div>
          <div style={{ fontSize: '0.8rem', color: '#16A34A', fontWeight: 600, marginTop: '4px' }}>
            🎉 {kpis.total_donations || 0} donations logged
          </div>
        </div>
      </div>

      {/* Grid: Inventory and Donors Breakdown */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '24px' }}>
        {/* Inventory Stock Visual Bars */}
        <div style={{ backgroundColor: '#FFFFFF', padding: '24px', borderRadius: '14px', border: '1px solid #E2E8F0' }}>
          <h3 style={{ margin: '0 0 16px 0', fontSize: '1.15rem', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Droplets size={18} color="#DC2626" /> Inventory by Blood Group
          </h3>
          {inv.length === 0 ? (
            <p style={{ color: '#94A3B8', textAlign: 'center', padding: '20px' }}>No inventory recorded yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {inv.map((item) => {
                const percent = Math.min(100, Math.round((item.total_units / maxInvUnits) * 100));
                return (
                  <div key={item.blood_group}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 700, marginBottom: '4px' }}>
                      <span style={{ color: '#DC2626' }}>🩸 {item.blood_group}</span>
                      <span style={{ color: '#0F172A' }}>{item.total_units} Unit(s)</span>
                    </div>
                    <div style={{ backgroundColor: '#F1F5F9', height: '10px', borderRadius: '9999px', overflow: 'hidden' }}>
                      <div style={{ backgroundColor: '#DC2626', width: `${percent}%`, height: '100%', borderRadius: '9999px', transition: 'width 0.5s ease' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Donors by Blood Group Visual Bars */}
        <div style={{ backgroundColor: '#FFFFFF', padding: '24px', borderRadius: '14px', border: '1px solid #E2E8F0' }}>
          <h3 style={{ margin: '0 0 16px 0', fontSize: '1.15rem', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Users size={18} color="#0284C7" /> Registered Donors by Group
          </h3>
          {donorsDist.length === 0 ? (
            <p style={{ color: '#94A3B8', textAlign: 'center', padding: '20px' }}>No donor distribution data yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {donorsDist.map((d) => {
                const percent = Math.min(100, Math.round((d.count / maxDonors) * 100));
                return (
                  <div key={d.blood_group}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 700, marginBottom: '4px' }}>
                      <span style={{ color: '#0284C7' }}>👤 {d.blood_group}</span>
                      <span style={{ color: '#0F172A' }}>{d.count} Donor(s)</span>
                    </div>
                    <div style={{ backgroundColor: '#F1F5F9', height: '10px', borderRadius: '9999px', overflow: 'hidden' }}>
                      <div style={{ backgroundColor: '#0284C7', width: `${percent}%`, height: '100%', borderRadius: '9999px', transition: 'width 0.5s ease' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Component Breakdown Card */}
      {compDist.length > 0 && (
        <div style={{ backgroundColor: '#FFFFFF', padding: '22px', borderRadius: '14px', border: '1px solid #E2E8F0', marginBottom: '24px' }}>
          <h3 style={{ margin: '0 0 14px 0', fontSize: '1.1rem', color: '#0F172A' }}>🧬 Biological Component Inventory Breakdown</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px' }}>
            {compDist.map((c) => (
              <div key={c.component_type} style={{ backgroundColor: '#F8FAFC', padding: '16px', borderRadius: '10px', border: '1px solid #E2E8F0', textAlign: 'center' }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>
                  {c.component_type.replace('_', ' ')}
                </div>
                <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#0F172A', marginTop: '4px' }}>
                  {c.total_units} Units
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AnalyticsPage;
