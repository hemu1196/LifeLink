import React, { useState, useEffect } from 'react';
import { bloodBankAPI } from '../../services/api';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { Link } from 'react-router-dom';
import { PlusCircle, BookmarkCheck, CheckCircle2, RotateCcw, AlertTriangle } from 'lucide-react';

export const InventoryManager = () => {
  const [activeTab, setActiveTab] = useState('inventory'); // 'inventory' or 'reservations'
  const [items, setItems] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState(null);

  const loadData = async () => {
    try {
      const [invRes, resRes] = await Promise.all([
        bloodBankAPI.getInventory(),
        bloodBankAPI.getReservations()
      ]);
      setItems(invRes.data);
      setReservations(resRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRelease = async (resId) => {
    try {
      await bloodBankAPI.releaseReservation(resId);
      setActionMessage('Reservation released back to available inventory.');
      setTimeout(() => setActionMessage(null), 3000);
      loadData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to release reservation.');
    }
  };

  const handleFulfill = async (resId) => {
    try {
      await bloodBankAPI.fulfillReservation(resId);
      setActionMessage('Reservation marked fulfilled and stock deducted.');
      setTimeout(() => setActionMessage(null), 3000);
      loadData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to fulfill reservation.');
    }
  };

  if (loading) return <LoadingSpinner text="Loading blood inventory..." />;

  const formatComponent = (type) => {
    switch (type) {
      case 'PLATELETS': return 'Platelets';
      case 'PLASMA': return 'Plasma';
      case 'RED_BLOOD_CELLS': return 'PRBC';
      default: return 'Whole Blood';
    }
  };

  return (
    <div style={{ maxWidth: '1150px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.8rem', color: '#0F172A' }}>📋 Blood Inventory & Reservation Registry</h2>
          <p style={{ margin: '4px 0 0 0', color: '#64748B' }}>
            Track individual tested batches, component lifespans, and hospital emergency reservations.
          </p>
        </div>

        <Link
          to="/blood-bank/add-stock"
          style={{
            backgroundColor: '#DC2626',
            color: 'white',
            padding: '10px 18px',
            borderRadius: '8px',
            textDecoration: 'none',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <PlusCircle size={16} /> + Add New Batch
        </Link>
      </div>

      {actionMessage && (
        <div style={{ padding: '12px 18px', backgroundColor: '#F0FDF4', border: '1px solid #86EFAC', borderRadius: '10px', color: '#166534', marginBottom: '20px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <CheckCircle2 size={18} /> {actionMessage}
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid #E2E8F0', marginBottom: '20px' }}>
        <button
          onClick={() => setActiveTab('inventory')}
          style={{
            padding: '10px 18px',
            border: 'none',
            borderBottom: activeTab === 'inventory' ? '3px solid #DC2626' : '3px solid transparent',
            background: 'transparent',
            fontWeight: 700,
            color: activeTab === 'inventory' ? '#DC2626' : '#64748B',
            cursor: 'pointer'
          }}
        >
          Batch Stock Records ({items.length})
        </button>
        <button
          onClick={() => setActiveTab('reservations')}
          style={{
            padding: '10px 18px',
            border: 'none',
            borderBottom: activeTab === 'reservations' ? '3px solid #DC2626' : '3px solid transparent',
            background: 'transparent',
            fontWeight: 700,
            color: activeTab === 'reservations' ? '#DC2626' : '#64748B',
            cursor: 'pointer'
          }}
        >
          Emergency Reservations ({reservations.filter(r => r.status === 'ACTIVE').length} Active)
        </button>
      </div>

      {activeTab === 'inventory' && (
        items.length === 0 ? (
          <div style={{ backgroundColor: '#FFFFFF', padding: '40px', textAlign: 'center', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
            <p style={{ color: '#64748B', margin: 0 }}>No inventory batches logged yet. Click <strong>+ Add New Batch</strong> to record stock.</p>
          </div>
        ) : (
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #E2E8F0', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#F8FAFC', textTransform: 'uppercase', fontSize: '0.75rem', color: '#64748B' }}>
                  <th style={{ padding: '14px 18px', textAlign: 'left' }}>Batch ID</th>
                  <th style={{ padding: '14px 18px', textAlign: 'left' }}>Blood Group</th>
                  <th style={{ padding: '14px 18px', textAlign: 'left' }}>Component</th>
                  <th style={{ padding: '14px 18px', textAlign: 'left' }}>Available Units</th>
                  <th style={{ padding: '14px 18px', textAlign: 'left' }}>Collection Date</th>
                  <th style={{ padding: '14px 18px', textAlign: 'left' }}>Expiry Date</th>
                  <th style={{ padding: '14px 18px', textAlign: 'left' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '14px 18px', fontWeight: 600 }}><code>BATCH-{item.id}</code></td>
                    <td style={{ padding: '14px 18px', fontWeight: 900, color: '#DC2626' }}>🩸 {item.blood_group}</td>
                    <td style={{ padding: '14px 18px' }}>{formatComponent(item.component_type)}</td>
                    <td style={{ padding: '14px 18px', fontWeight: 700 }}>{item.units} Unit(s)</td>
                    <td style={{ padding: '14px 18px', color: '#64748B' }}>{item.collection_date}</td>
                    <td style={{ padding: '14px 18px', color: '#64748B' }}>{item.expiry_date}</td>
                    <td style={{ padding: '14px 18px' }}>
                      <span style={{
                        fontWeight: 800,
                        fontSize: '0.75rem',
                        color: item.status === 'AVAILABLE' ? '#166534' : '#9A3412',
                        backgroundColor: item.status === 'AVAILABLE' ? '#DCFCE7' : '#FFEDD5',
                        padding: '4px 10px',
                        borderRadius: '9999px'
                      }}>
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {activeTab === 'reservations' && (
        reservations.length === 0 ? (
          <div style={{ backgroundColor: '#FFFFFF', padding: '40px', textAlign: 'center', borderRadius: '12px', border: '1px solid #E2E8F0' }}>
            <p style={{ color: '#64748B', margin: 0 }}>No reservations logged yet.</p>
          </div>
        ) : (
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #E2E8F0', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#F8FAFC', textTransform: 'uppercase', fontSize: '0.75rem', color: '#64748B' }}>
                  <th style={{ padding: '14px 18px', textAlign: 'left' }}>Reservation ID</th>
                  <th style={{ padding: '14px 18px', textAlign: 'left' }}>Batch ID</th>
                  <th style={{ padding: '14px 18px', textAlign: 'left' }}>Units Reserved</th>
                  <th style={{ padding: '14px 18px', textAlign: 'left' }}>Reserved Date</th>
                  <th style={{ padding: '14px 18px', textAlign: 'left' }}>Notes</th>
                  <th style={{ padding: '14px 18px', textAlign: 'left' }}>Status</th>
                  <th style={{ padding: '14px 18px', textAlign: 'left' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {reservations.map((res) => (
                  <tr key={res.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '14px 18px' }}><code>RES-{res.id}</code></td>
                    <td style={{ padding: '14px 18px' }}><code>BATCH-{res.inventory_id}</code></td>
                    <td style={{ padding: '14px 18px', fontWeight: 700 }}>{res.units} Unit(s)</td>
                    <td style={{ padding: '14px 18px', color: '#64748B', fontSize: '0.85rem' }}>
                      {res.reserved_at ? new Date(res.reserved_at).toLocaleDateString() : 'N/A'}
                    </td>
                    <td style={{ padding: '14px 18px', color: '#475569', fontSize: '0.85rem' }}>{res.notes || '—'}</td>
                    <td style={{ padding: '14px 18px' }}>
                      <span style={{
                        fontWeight: 800,
                        fontSize: '0.75rem',
                        color: res.status === 'ACTIVE' ? '#1E40AF' : res.status === 'FULFILLED' ? '#166534' : '#64748B',
                        backgroundColor: res.status === 'ACTIVE' ? '#DBEAFE' : res.status === 'FULFILLED' ? '#DCFCE7' : '#F1F5F9',
                        padding: '4px 10px',
                        borderRadius: '9999px'
                      }}>
                        {res.status}
                      </span>
                    </td>
                    <td style={{ padding: '14px 18px' }}>
                      {res.status === 'ACTIVE' ? (
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            onClick={() => handleFulfill(res.id)}
                            style={{ backgroundColor: '#16A34A', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}
                          >
                            Fulfill
                          </button>
                          <button
                            onClick={() => handleRelease(res.id)}
                            style={{ backgroundColor: '#64748B', color: 'white', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
                          >
                            Release
                          </button>
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.8rem', color: '#94A3B8' }}>—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}
    </div>
  );
};

export default InventoryManager;
