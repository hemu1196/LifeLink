import React, { useState } from 'react';
import { bloodBankAPI } from '../../services/api';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, AlertCircle, PlusCircle } from 'lucide-react';

export const AddStock = () => {
  const navigate = useNavigate();
  const today = new Date().toISOString().split('T')[0];

  const getExpiryDays = (comp) => {
    switch (comp) {
      case 'PLATELETS': return 7;
      case 'PLASMA': return 365;
      case 'RED_BLOOD_CELLS': return 42;
      default: return 35;
    }
  };

  const calculateExpiry = (comp) => {
    const days = getExpiryDays(comp);
    return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  };

  const [formData, setFormData] = useState({
    blood_group: 'O-',
    component_type: 'WHOLE_BLOOD',
    units: 5,
    collection_date: today,
    expiry_date: calculateExpiry('WHOLE_BLOOD')
  });
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  const handleComponentChange = (e) => {
    const comp = e.target.value;
    setFormData({
      ...formData,
      component_type: comp,
      expiry_date: calculateExpiry(comp)
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);
    setError(null);
    try {
      await bloodBankAPI.addInventory(formData);
      setMessage(`Successfully added ${formData.units} unit(s) of ${formData.blood_group} (${formData.component_type}) to inventory!`);
      setTimeout(() => navigate('/blood-bank/inventory'), 1500);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to add inventory.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '650px', margin: '0 auto' }}>
      <button
        onClick={() => navigate('/blood-bank/dashboard')}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          background: 'none',
          border: 'none',
          color: '#64748B',
          cursor: 'pointer',
          fontWeight: 600,
          marginBottom: '16px'
        }}
      >
        <ArrowLeft size={16} /> Back to Dashboard
      </button>

      <h2 style={{ margin: '0 0 6px 0', fontSize: '1.6rem', color: '#0F172A' }}>➕ Add Blood Inventory Batch</h2>
      <p style={{ color: '#64748B', margin: '0 0 20px 0' }}>
        Log tested, verified units of blood and biological components into the bank inventory.
      </p>

      {message && (
        <div style={{ padding: '12px 16px', backgroundColor: '#F0FDF4', border: '1px solid #86EFAC', borderRadius: '10px', color: '#166534', marginBottom: '16px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <CheckCircle2 size={18} /> {message}
        </div>
      )}

      {error && (
        <div style={{ padding: '12px 16px', backgroundColor: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: '10px', color: '#991B1B', marginBottom: '16px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <AlertCircle size={18} /> {error}
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ backgroundColor: '#FFFFFF', padding: '26px', borderRadius: '14px', border: '1px solid #E2E8F0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '18px' }}>
          <div>
            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: '#334155' }}>Blood Group *</label>
            <select value={formData.blood_group} onChange={(e) => setFormData({ ...formData, blood_group: e.target.value })} style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}>
              {['O-', 'O+', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map(bg => <option key={bg} value={bg}>{bg}</option>)}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: '#334155' }}>Component Type *</label>
            <select value={formData.component_type} onChange={handleComponentChange} style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}>
              <option value="WHOLE_BLOOD">Whole Blood</option>
              <option value="RED_BLOOD_CELLS">Packed Red Cells (PRBC)</option>
              <option value="PLATELETS">Platelets (SDP/RDP)</option>
              <option value="PLASMA">Fresh Frozen Plasma (FFP)</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: '#334155' }}>Units Count *</label>
            <input type="number" min="1" max="100" required value={formData.units} onChange={(e) => setFormData({ ...formData, units: Math.max(1, Number(e.target.value)) })} style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }} />
          </div>

          <div>
            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: '#334155' }}>Collection Date *</label>
            <input type="date" required value={formData.collection_date} onChange={(e) => setFormData({ ...formData, collection_date: e.target.value })} style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }} />
          </div>

          <div style={{ gridColumn: 'span 2' }}>
            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: '#334155' }}>Expiry Date *</label>
            <input type="date" required value={formData.expiry_date} onChange={(e) => setFormData({ ...formData, expiry_date: e.target.value })} style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }} />
            <small style={{ color: '#64748B', display: 'block', marginTop: '4px' }}>
              Auto-calculated based on component lifespan standard ({getExpiryDays(formData.component_type)} days).
            </small>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          style={{
            width: '100%',
            backgroundColor: '#DC2626',
            color: 'white',
            border: 'none',
            padding: '12px',
            borderRadius: '9px',
            fontWeight: 700,
            cursor: 'pointer',
            marginTop: '22px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px'
          }}
        >
          <PlusCircle size={18} /> {submitting ? 'Recording Batch...' : 'Record Blood Inventory Batch'}
        </button>
      </form>
    </div>
  );
};

export default AddStock;
