import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { donorAPI } from '../services/api';
import { AlertCircle, Clock, MapPin, Phone, Heart, CheckCircle2, Droplets, Info } from 'lucide-react';

export const EmergencyCard = ({ request, onResponded }) => {
  const { user } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  const handleDonate = async () => {
    if (!user) {
      setError('Please sign in as a Donor to respond to emergency blood requirements.');
      return;
    }
    if (user.role !== 'donor') {
      setError('Only registered Donors can respond to blood requirements.');
      return;
    }

    setSubmitting(true);
    setError(null);
    setMessage(null);

    try {
      const res = await donorAPI.respond(request.id);
      setMessage(`🎉 Response Submitted! ${request.hospital_name} has received your donation offer for Ref ${request.patient_reference}.`);
      if (onResponded) onResponded();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to submit response.');
    } finally {
      setSubmitting(false);
    }
  };

  const priorityColor = request.priority === 'CRITICAL' ? '#DC2626' : request.priority === 'URGENT' ? '#EA580C' : '#16A34A';
  const priorityBg = request.priority === 'CRITICAL' ? '#FEF2F2' : request.priority === 'URGENT' ? '#FFF7ED' : '#F0FDF4';

  const formatComponent = (type) => {
    switch (type) {
      case 'PLATELETS': return 'Platelets (SDP/RDP)';
      case 'PLASMA': return 'Fresh Frozen Plasma (FFP)';
      case 'RED_BLOOD_CELLS': return 'Packed RBC (PRBC)';
      default: return 'Whole Blood';
    }
  };

  return (
    <div style={{
      backgroundColor: '#FFFFFF',
      borderLeft: `6px solid ${priorityColor}`,
      border: '1px solid #E2E8F0',
      borderLeftWidth: '6px',
      borderRadius: '14px',
      padding: '22px',
      marginBottom: '18px',
      boxShadow: '0 2px 6px rgba(0,0,0,0.03)'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
        <div style={{ display: 'flex', gap: '18px', alignItems: 'center' }}>
          {/* Blood Group Badge */}
          <div style={{
            backgroundColor: '#FEF2F2',
            border: '2px solid #FCA5A5',
            borderRadius: '14px',
            padding: '14px 20px',
            textAlign: 'center',
            minWidth: '95px'
          }}>
            <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#991B1B', letterSpacing: '0.05em' }}>REQUIRED</span>
            <div style={{ fontSize: '2.4rem', fontWeight: 900, color: '#DC2626', lineHeight: 1.05 }}>{request.blood_group}</div>
            <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#475569' }}>
              💉 {request.units_required} Unit(s)
            </span>
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <h3 style={{ margin: 0, fontSize: '1.3rem', color: '#0F172A', fontWeight: 800 }}>
                🏥 {request.hospital_name}
              </h3>
              <span style={{
                backgroundColor: '#F1F5F9',
                color: '#475569',
                fontSize: '0.75rem',
                fontWeight: 700,
                padding: '3px 8px',
                borderRadius: '6px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px'
              }}>
                <Droplets size={12} /> {formatComponent(request.component_type)}
              </span>
            </div>

            <p style={{ margin: '6px 0 0 0', color: '#475569', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '5px' }}>
              <MapPin size={15} color="#DC2626" /> <strong>Location:</strong> {request.location}
            </p>
            <p style={{ margin: '4px 0 0 0', color: '#64748B', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '5px' }}>
              <Clock size={15} /> <strong>Required By:</strong> {request.required_date} | 🏷️ <strong>Ref:</strong> <code>{request.patient_reference}</code>
            </p>
            {request.notes && (
              <p style={{ margin: '6px 0 0 0', color: '#0369A1', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '4px', backgroundColor: '#F0F9FF', padding: '4px 8px', borderRadius: '6px' }}>
                <Info size={14} /> <em>"{request.notes}"</em>
              </p>
            )}
          </div>
        </div>

        {/* Priority & Action */}
        <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
          <span style={{
            backgroundColor: priorityBg,
            color: priorityColor,
            border: `1px solid ${priorityColor}`,
            padding: '5px 14px',
            borderRadius: '9999px',
            fontSize: '0.75rem',
            fontWeight: 800,
            textTransform: 'uppercase',
            letterSpacing: '0.04em'
          }}>
            ● {request.priority} PRIORITY
          </span>

          <div style={{ fontSize: '0.85rem', color: '#475569', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Phone size={14} /> {request.contact_dept}
          </div>

          {request.units_fulfilled > 0 && (
            <div style={{ fontSize: '0.8rem', color: '#16A34A', fontWeight: 700 }}>
              ✓ {request.units_fulfilled} of {request.units_required} units fulfilled
            </div>
          )}

          <button
            onClick={handleDonate}
            disabled={submitting}
            style={{
              backgroundColor: '#DC2626',
              color: '#FFFFFF',
              border: 'none',
              padding: '10px 22px',
              borderRadius: '9px',
              fontWeight: 800,
              fontSize: '0.95rem',
              cursor: submitting ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginTop: '4px',
              boxShadow: '0 2px 4px rgba(220, 38, 38, 0.25)',
              transition: 'background-color 0.15s ease'
            }}
          >
            <Heart size={16} fill="#FFFFFF" /> {submitting ? 'Submitting...' : '❤️ I Can Donate'}
          </button>
        </div>
      </div>

      {message && (
        <div style={{ marginTop: '14px', padding: '12px 16px', backgroundColor: '#F0FDF4', border: '1px solid #86EFAC', borderRadius: '8px', color: '#166534', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <CheckCircle2 size={18} /> {message}
        </div>
      )}

      {error && (
        <div style={{ marginTop: '14px', padding: '12px 16px', backgroundColor: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: '8px', color: '#991B1B', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <AlertCircle size={18} /> {error}
        </div>
      )}
    </div>
  );
};

export default EmergencyCard;
