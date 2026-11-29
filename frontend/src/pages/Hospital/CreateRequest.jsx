import React, { useState } from 'react';
import { hospitalAPI } from '../../services/api';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, PlusCircle, ArrowLeft } from 'lucide-react';

export const CreateRequest = () => {
  const navigate = useNavigate();
  const generateRef = () => `PT${Math.floor(1000 + Math.random() * 9000)}`;

  const [formData, setFormData] = useState({
    patient_reference: generateRef(),
    blood_group: 'O-',
    component_type: 'WHOLE_BLOOD',
    units_required: 1,
    priority: 'CRITICAL',
    required_date: '',
    location: '',
    contact_dept: '',
    notes: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.required_date || !formData.location || !formData.contact_dept) {
      setError('Please fill in all mandatory fields.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await hospitalAPI.createRequest(formData);
      navigate('/hospital/manage-requests');
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to publish request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '750px', margin: '0 auto' }}>
      <button
        onClick={() => navigate('/hospital/dashboard')}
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

      <h2 style={{ margin: '0 0 8px 0', fontSize: '1.6rem', color: '#0F172A' }}>➕ Create Emergency Blood Request</h2>
      <p style={{ color: '#64748B', margin: '0 0 24px 0' }}>
        Publish verified emergency blood requirements to the live board and alert eligible donors.
      </p>

      {error && (
        <div style={{
          padding: '14px',
          backgroundColor: '#FEF2F2',
          border: '1px solid #FCA5A5',
          color: '#991B1B',
          borderRadius: '10px',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px'
        }}>
          <AlertCircle size={20} />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} style={{
        backgroundColor: '#FFFFFF',
        padding: '28px',
        borderRadius: '14px',
        border: '1px solid #E2E8F0',
        boxShadow: '0 2px 4px rgba(0,0,0,0.02)'
      }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          <div>
            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: '#334155' }}>
              Patient Reference (Anonymized) *
            </label>
            <input
              type="text"
              required
              value={formData.patient_reference}
              onChange={(e) => setFormData({ ...formData, patient_reference: e.target.value })}
              placeholder="e.g. PT1025"
              style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: '#334155' }}>
              Blood Group Required *
            </label>
            <select
              value={formData.blood_group}
              onChange={(e) => setFormData({ ...formData, blood_group: e.target.value })}
              style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
            >
              {['O-', 'O+', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map(bg => <option key={bg} value={bg}>{bg}</option>)}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: '#334155' }}>
              Component Type *
            </label>
            <select
              value={formData.component_type}
              onChange={(e) => setFormData({ ...formData, component_type: e.target.value })}
              style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
            >
              <option value="WHOLE_BLOOD">Whole Blood</option>
              <option value="RED_BLOOD_CELLS">Packed Red Blood Cells (PRBC)</option>
              <option value="PLATELETS">Platelets (SDP / RDP)</option>
              <option value="PLASMA">Fresh Frozen Plasma (FFP)</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: '#334155' }}>
              Units Required *
            </label>
            <input
              type="number"
              min="1"
              max="50"
              required
              value={formData.units_required}
              onChange={(e) => setFormData({ ...formData, units_required: Math.max(1, Number(e.target.value)) })}
              style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: '#334155' }}>
              Priority Level *
            </label>
            <select
              value={formData.priority}
              onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
              style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
            >
              <option value="CRITICAL">🔴 CRITICAL (Immediate surgery / ICU)</option>
              <option value="URGENT">🟠 URGENT (Required today)</option>
              <option value="NORMAL">🟢 NORMAL (Planned procedure)</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: '#334155' }}>
              Required By Date & Time *
            </label>
            <input
              type="datetime-local"
              required
              value={formData.required_date}
              onChange={(e) => setFormData({ ...formData, required_date: e.target.value })}
              style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
            />
          </div>

          <div style={{ gridColumn: 'span 2' }}>
            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: '#334155' }}>
              Hospital Location / Department Address *
            </label>
            <input
              type="text"
              required
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              placeholder="e.g. Block B, Trauma Center, Coimbatore"
              style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
            />
          </div>

          <div style={{ gridColumn: 'span 2' }}>
            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: '#334155' }}>
              Contact Department & Emergency Phone *
            </label>
            <input
              type="text"
              required
              value={formData.contact_dept}
              onChange={(e) => setFormData({ ...formData, contact_dept: e.target.value })}
              placeholder="e.g. Blood Transfusion Dept (+91 98765 43210)"
              style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
            />
          </div>

          <div style={{ gridColumn: 'span 2' }}>
            <label style={{ display: 'block', fontWeight: 600, fontSize: '0.85rem', marginBottom: '6px', color: '#334155' }}>
              Clinical Notes / Specific Instructions (Optional)
            </label>
            <textarea
              rows="3"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Optional clinical details or instructions for responding donors..."
              style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
            />
          </div>
        </div>

        <div style={{ marginTop: '24px', display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
          <button
            type="button"
            onClick={() => navigate('/hospital/dashboard')}
            style={{
              padding: '10px 20px',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              backgroundColor: '#FFFFFF',
              color: '#475569',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            style={{
              padding: '10px 24px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: '#DC2626',
              color: '#FFFFFF',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            <PlusCircle size={18} />
            {submitting ? 'Publishing Request...' : 'Publish to Emergency Board'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreateRequest;
