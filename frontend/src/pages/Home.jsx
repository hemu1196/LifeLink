import React, { useState, useEffect } from 'react';
import { emergencyBoardAPI } from '../services/api';
import { EmergencyCard } from '../components/EmergencyCard';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { DonorAwarenessSection } from '../components/DonorAwarenessSection';
import { FAQSection } from '../components/FAQSection';
import { Flame, RefreshCw, Search, Filter, ShieldAlert, Heart, Building2, MapPin } from 'lucide-react';

export const Home = () => {
  const [requests, setRequests] = useState([]);
  const [priority, setPriority] = useState('ALL');
  const [bloodGroup, setBloodGroup] = useState('ALL');
  const [componentType, setComponentType] = useState('ALL');
  const [citySearch, setCitySearch] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchBoard = async () => {
    setLoading(true);
    try {
      const params = {};
      if (priority !== 'ALL') params.priority = priority;
      if (bloodGroup !== 'ALL') params.blood_group = bloodGroup;
      if (componentType !== 'ALL') params.component_type = componentType;
      if (citySearch.trim()) params.city = citySearch.trim();

      const res = await emergencyBoardAPI.getBoard(params);
      setRequests(res.data);
    } catch (err) {
      console.error('Error fetching emergency board:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBoard();
  }, [priority, bloodGroup, componentType]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchBoard();
  };

  const criticalCount = requests.filter(r => r.priority === 'CRITICAL').length;
  const urgentCount = requests.filter(r => r.priority === 'URGENT').length;

  return (
    <div style={{ maxWidth: '1150px', margin: '0 auto', padding: '10px 0' }}>
      {/* Hero Banner */}
      <div style={{
        background: 'linear-gradient(135deg, #DC2626 0%, #991B1B 100%)',
        color: 'white',
        padding: '36px',
        borderRadius: '18px',
        marginBottom: '25px',
        boxShadow: '0 10px 25px -5px rgba(220, 38, 38, 0.3)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '20px'
      }}>
        <div style={{ maxWidth: '650px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', backgroundColor: 'rgba(255,255,255,0.2)', padding: '5px 12px', borderRadius: '9999px', fontSize: '0.85rem', fontWeight: 700, marginBottom: '12px' }}>
            <Flame size={16} /> LIVE EMERGENCY BOARD
          </div>
          <h1 style={{ margin: 0, fontSize: '2.5rem', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.15 }}>
            Every Second Saves a Life.
          </h1>
          <p style={{ margin: '10px 0 0 0', fontSize: '1.15rem', color: '#FEE2E2', lineHeight: 1.5 }}>
            Direct emergency blood requirements published exclusively by verified hospitals. Eligible donors can instantly respond.
          </p>
        </div>

        {/* Live Counters */}
        <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
          <div style={{ backgroundColor: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(8px)', padding: '16px 20px', borderRadius: '12px', textAlign: 'center', minWidth: '110px' }}>
            <div style={{ fontSize: '2rem', fontWeight: 800 }}>{requests.length}</div>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#FEE2E2' }}>Active Requests</div>
          </div>
          <div style={{ backgroundColor: 'rgba(239,68,68,0.4)', backdropFilter: 'blur(8px)', padding: '16px 20px', borderRadius: '12px', textAlign: 'center', minWidth: '110px' }}>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: '#FEF08A' }}>{criticalCount}</div>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#FEF2F2' }}>Critical Today</div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div style={{
        backgroundColor: '#FFFFFF',
        padding: '20px',
        borderRadius: '14px',
        border: '1px solid #E2E8F0',
        marginBottom: '24px',
        boxShadow: '0 2px 4px rgba(0,0,0,0.02)'
      }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px', alignItems: 'center', justifyContent: 'space-between' }}>
          {/* Priority Filters */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {[
              { id: 'ALL', label: 'All Requests' },
              { id: 'CRITICAL', label: '🔴 Critical' },
              { id: 'URGENT', label: '🟠 Urgent' },
              { id: 'NORMAL', label: '🟢 Normal' }
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => setPriority(p.id)}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  border: priority === p.id ? '2px solid #DC2626' : '1px solid #E2E8F0',
                  backgroundColor: priority === p.id ? '#FEF2F2' : '#FFFFFF',
                  color: priority === p.id ? '#DC2626' : '#475569',
                  transition: 'all 0.15s ease'
                }}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* City Search Form */}
          <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: '8px', flex: 1, maxWidth: '380px' }}>
            <div style={{ position: 'relative', width: '100%' }}>
              <input
                type="text"
                placeholder="Filter by city or hospital..."
                value={citySearch}
                onChange={(e) => setCitySearch(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px 8px 36px',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  boxSizing: 'border-box',
                  fontSize: '0.9rem'
                }}
              />
              <Search size={16} style={{ position: 'absolute', left: '12px', top: '10px', color: '#94A3B8' }} />
            </div>
            <button
              type="submit"
              style={{
                backgroundColor: '#DC2626',
                color: 'white',
                border: 'none',
                padding: '8px 16px',
                borderRadius: '8px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => { setCitySearch(''); setPriority('ALL'); setBloodGroup('ALL'); setComponentType('ALL'); fetchBoard(); }}
              title="Reset Filters"
              style={{
                backgroundColor: '#F1F5F9',
                color: '#475569',
                border: '1px solid #CBD5E1',
                padding: '8px 12px',
                borderRadius: '8px',
                cursor: 'pointer'
              }}
            >
              <RefreshCw size={16} />
            </button>
          </form>
        </div>

        {/* Blood Group and Component Filter Badges */}
        <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid #F1F5F9', display: 'flex', gap: '20px', flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748B' }}>BLOOD GROUP:</span>
            {['ALL', 'O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'].map((bg) => (
              <button
                key={bg}
                onClick={() => setBloodGroup(bg)}
                style={{
                  padding: '4px 10px',
                  borderRadius: '6px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: bloodGroup === bg ? '1px solid #DC2626' : '1px solid #E2E8F0',
                  backgroundColor: bloodGroup === bg ? '#DC2626' : '#F8FAFC',
                  color: bloodGroup === bg ? '#FFFFFF' : '#334155'
                }}
              >
                {bg}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#64748B' }}>COMPONENT:</span>
            {[
              { id: 'ALL', label: 'All' },
              { id: 'WHOLE_BLOOD', label: 'Whole Blood' },
              { id: 'PLATELETS', label: 'Platelets' },
              { id: 'PLASMA', label: 'Plasma' },
              { id: 'RED_BLOOD_CELLS', label: 'PRBC' }
            ].map((comp) => (
              <button
                key={comp.id}
                onClick={() => setComponentType(comp.id)}
                style={{
                  padding: '4px 10px',
                  borderRadius: '6px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: componentType === comp.id ? '1px solid #0284C7' : '1px solid #E2E8F0',
                  backgroundColor: componentType === comp.id ? '#0284C7' : '#F8FAFC',
                  color: componentType === comp.id ? '#FFFFFF' : '#334155'
                }}
              >
                {comp.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Emergency Request Cards List */}
      {loading ? (
        <LoadingSpinner text="Fetching live emergency blood requirements..." />
      ) : requests.length === 0 ? (
        <div style={{
          backgroundColor: '#FFFFFF',
          padding: '60px 20px',
          textAlign: 'center',
          borderRadius: '16px',
          border: '1px solid #E2E8F0'
        }}>
          <div style={{ fontSize: '3rem', marginBottom: '10px' }}>✨</div>
          <h3 style={{ margin: '0 0 6px 0', fontSize: '1.3rem', color: '#0F172A' }}>No Active Requirements Found</h3>
          <p style={{ color: '#64748B', maxWidth: '420px', margin: '0 auto' }}>
            There are currently no active emergency blood requirements matching your selected filters.
          </p>
        </div>
      ) : (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <p style={{ color: '#475569', fontWeight: 600, margin: 0 }}>
              Showing {requests.length} active emergency requirement(s):
            </p>
          </div>
          {requests.map((req) => (
            <EmergencyCard key={req.id} request={req} onResponded={fetchBoard} />
          ))}
        </div>
      )}

      {/* Donor Education & Component Compatibility */}
      <DonorAwarenessSection />

      {/* Frequently Asked Questions */}
      <FAQSection />
    </div>
  );
};

export default Home;
