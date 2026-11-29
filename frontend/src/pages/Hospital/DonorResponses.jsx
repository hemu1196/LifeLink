import React, { useState, useEffect } from 'react';
import { hospitalAPI } from '../../services/api';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { CheckCircle2, PhoneCall, Check, X, Heart, Clock } from 'lucide-react';

export const DonorResponses = () => {
  const [responses, setResponses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState(null);

  const fetchResponses = async () => {
    try {
      const res = await hospitalAPI.getDonorResponses();
      setResponses(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResponses();
  }, []);

  const handleUpdateStatus = async (id, status, donorName, patientRef) => {
    try {
      await hospitalAPI.updateResponseStatus(id, status);
      setActionMessage(`Updated response for ${donorName} (Ref ${patientRef}) to ${status}.`);
      setTimeout(() => setActionMessage(null), 4000);
      fetchResponses();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update response status.');
    }
  };

  if (loading) return <LoadingSpinner text="Loading donor response registry..." />;

  const getStatusBadge = (status) => {
    switch (status) {
      case 'COMPLETED':
        return { bg: '#DCFCE7', color: '#166534', label: '✓ COMPLETED' };
      case 'ACCEPTED':
        return { bg: '#DBEAFE', color: '#1E40AF', label: '● ACCEPTED' };
      case 'CONTACTED':
        return { bg: '#FEF3C7', color: '#92400E', label: '📞 CONTACTED' };
      case 'DECLINED':
        return { bg: '#F1F5F9', color: '#64748B', label: '✕ DECLINED' };
      default:
        return { bg: '#FFF7ED', color: '#C2410C', label: '⏳ INTERESTED' };
    }
  };

  return (
    <div style={{ maxWidth: '1150px', margin: '0 auto' }}>
      <div style={{ marginBottom: '24px' }}>
        <h2 style={{ margin: 0, fontSize: '1.8rem', color: '#0F172A' }}>👥 Donor Emergency Responses</h2>
        <p style={{ margin: '4px 0 0 0', color: '#64748B' }}>
          Real-time volunteer responses to your hospital's published blood requirements.
        </p>
      </div>

      {actionMessage && (
        <div style={{
          backgroundColor: '#F0FDF4',
          border: '1px solid #86EFAC',
          color: '#166534',
          padding: '12px 18px',
          borderRadius: '10px',
          marginBottom: '20px',
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <CheckCircle2 size={18} /> {actionMessage}
        </div>
      )}

      {responses.length === 0 ? (
        <div style={{ backgroundColor: '#FFFFFF', padding: '50px 20px', textAlign: 'center', borderRadius: '14px', border: '1px solid #E2E8F0' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '8px' }}>⏳</div>
          <h3 style={{ margin: 0, color: '#0F172A' }}>No Donor Responses Yet</h3>
          <p style={{ color: '#64748B', margin: '6px 0 0 0' }}>
            When eligible donors click "I Can Donate" on the live board, their contact details will appear here.
          </p>
        </div>
      ) : (
        <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', border: '1px solid #E2E8F0', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#F8FAFC', textTransform: 'uppercase', fontSize: '0.75rem', color: '#64748B' }}>
                <th style={{ padding: '14px 18px', textAlign: 'left' }}>Patient Ref</th>
                <th style={{ padding: '14px 18px', textAlign: 'left' }}>Donor Name</th>
                <th style={{ padding: '14px 18px', textAlign: 'left' }}>Blood Group</th>
                <th style={{ padding: '14px 18px', textAlign: 'left' }}>City & Phone</th>
                <th style={{ padding: '14px 18px', textAlign: 'left' }}>Response Date</th>
                <th style={{ padding: '14px 18px', textAlign: 'left' }}>Status</th>
                <th style={{ padding: '14px 18px', textAlign: 'left' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {responses.map((resp) => {
                const badge = getStatusBadge(resp.status);
                const isFinal = resp.status === 'COMPLETED' || resp.status === 'DECLINED';

                return (
                  <tr key={resp.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                    <td style={{ padding: '14px 18px' }}>
                      <code>{resp.patient_reference}</code>
                    </td>
                    <td style={{ padding: '14px 18px', fontWeight: 700, color: '#0F172A' }}>
                      {resp.donor_name}
                    </td>
                    <td style={{ padding: '14px 18px', fontWeight: 900, color: '#DC2626' }}>
                      🩸 {resp.blood_group}
                    </td>
                    <td style={{ padding: '14px 18px' }}>
                      <div style={{ fontWeight: 600 }}>{resp.phone}</div>
                      <div style={{ fontSize: '0.8rem', color: '#64748B' }}>{resp.city}</div>
                    </td>
                    <td style={{ padding: '14px 18px', fontSize: '0.85rem', color: '#64748B' }}>
                      {resp.response_date ? new Date(resp.response_date).toLocaleDateString() : 'Today'}
                    </td>
                    <td style={{ padding: '14px 18px' }}>
                      <span style={{
                        backgroundColor: badge.bg,
                        color: badge.color,
                        padding: '4px 10px',
                        borderRadius: '9999px',
                        fontSize: '0.75rem',
                        fontWeight: 800
                      }}>
                        {badge.label}
                      </span>
                    </td>
                    <td style={{ padding: '14px 18px' }}>
                      {!isFinal ? (
                        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          <button
                            onClick={() => handleUpdateStatus(resp.id, 'ACCEPTED', resp.donor_name, resp.patient_reference)}
                            title="Accept response and alert donor"
                            style={{
                              backgroundColor: '#2563EB',
                              color: 'white',
                              border: 'none',
                              padding: '6px 12px',
                              borderRadius: '6px',
                              fontSize: '0.8rem',
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            Accept
                          </button>
                          <button
                            onClick={() => handleUpdateStatus(resp.id, 'CONTACTED', resp.donor_name, resp.patient_reference)}
                            title="Mark as contacted"
                            style={{
                              backgroundColor: '#D97706',
                              color: 'white',
                              border: 'none',
                              padding: '6px 12px',
                              borderRadius: '6px',
                              fontSize: '0.8rem',
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            Contacted
                          </button>
                          <button
                            onClick={() => handleUpdateStatus(resp.id, 'COMPLETED', resp.donor_name, resp.patient_reference)}
                            title="Donation completed at hospital"
                            style={{
                              backgroundColor: '#16A34A',
                              color: 'white',
                              border: 'none',
                              padding: '6px 12px',
                              borderRadius: '6px',
                              fontSize: '0.8rem',
                              fontWeight: 700,
                              cursor: 'pointer'
                            }}
                          >
                            Complete
                          </button>
                          <button
                            onClick={() => handleUpdateStatus(resp.id, 'DECLINED', resp.donor_name, resp.patient_reference)}
                            title="Decline response"
                            style={{
                              backgroundColor: '#64748B',
                              color: 'white',
                              border: 'none',
                              padding: '6px 12px',
                              borderRadius: '6px',
                              fontSize: '0.8rem',
                              fontWeight: 600,
                              cursor: 'pointer'
                            }}
                          >
                            Decline
                          </button>
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.8rem', color: '#94A3B8', fontWeight: 600 }}>
                          No further action
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default DonorResponses;
