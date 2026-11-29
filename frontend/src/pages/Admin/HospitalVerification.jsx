import React, { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { CheckCircle2, XCircle, ShieldCheck, Building2, Droplet, History } from 'lucide-react';

export const HospitalVerification = () => {
  const [activeTab, setActiveTab] = useState('hospitals'); // 'hospitals', 'blood_banks', 'audit_logs'
  const [hospitals, setHospitals] = useState([]);
  const [bloodBanks, setBloodBanks] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [rejectionModal, setRejectionModal] = useState({ open: false, type: '', id: null, name: '' });
  const [rejectionReason, setRejectionReason] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [hospRes, bbRes, auditRes] = await Promise.all([
        adminAPI.getHospitals(),
        adminAPI.getBloodBanks(),
        adminAPI.getAuditLogs(30, 0)
      ]);
      setHospitals(hospRes.data);
      setBloodBanks(bbRes.data);
      setAuditLogs(auditRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleVerify = async (type, id, status, reason = '') => {
    try {
      if (type === 'hospital') {
        await adminAPI.verifyHospital(id, status, reason);
      } else {
        await adminAPI.verifyBloodBank(id, status, reason);
      }
      setRejectionModal({ open: false, type: '', id: null, name: '' });
      setRejectionReason('');
      fetchData();
    } catch (err) {
      alert(err.response?.data?.detail || 'Failed to update verification status.');
    }
  };

  if (loading) return <LoadingSpinner text="Loading organization verification records..." />;

  const pendingHospitals = hospitals.filter(h => h.verification_status === 'PENDING');
  const verifiedHospitals = hospitals.filter(h => h.verification_status === 'VERIFIED');

  const pendingBloodBanks = bloodBanks.filter(b => b.verification_status === 'PENDING');
  const verifiedBloodBanks = bloodBanks.filter(b => b.verification_status === 'VERIFIED');

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.6rem', color: '#0F172A' }}>🏛️ Organization Verification & Regulatory Desk</h2>
          <p style={{ margin: '4px 0 0 0', color: '#64748B' }}>
            Review, verify licenses, and authorize hospitals and blood banks to manage emergency supplies.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '8px', borderBottom: '1px solid #E2E8F0', marginBottom: '24px' }}>
        <button
          onClick={() => setActiveTab('hospitals')}
          style={{
            padding: '10px 18px',
            border: 'none',
            borderBottom: activeTab === 'hospitals' ? '3px solid #DC2626' : '3px solid transparent',
            backgroundColor: 'transparent',
            fontWeight: 700,
            color: activeTab === 'hospitals' ? '#DC2626' : '#64748B',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <Building2 size={18} /> Hospitals ({pendingHospitals.length} Pending)
        </button>

        <button
          onClick={() => setActiveTab('blood_banks')}
          style={{
            padding: '10px 18px',
            border: 'none',
            borderBottom: activeTab === 'blood_banks' ? '3px solid #DC2626' : '3px solid transparent',
            backgroundColor: 'transparent',
            fontWeight: 700,
            color: activeTab === 'blood_banks' ? '#DC2626' : '#64748B',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <Droplet size={18} /> Blood Banks ({pendingBloodBanks.length} Pending)
        </button>

        <button
          onClick={() => setActiveTab('audit_logs')}
          style={{
            padding: '10px 18px',
            border: 'none',
            borderBottom: activeTab === 'audit_logs' ? '3px solid #DC2626' : '3px solid transparent',
            backgroundColor: 'transparent',
            fontWeight: 700,
            color: activeTab === 'audit_logs' ? '#DC2626' : '#64748B',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <History size={18} /> Regulatory Audit Trail
        </button>
      </div>

      {/* Rejection Modal */}
      {rejectionModal.open && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div style={{ backgroundColor: '#FFFFFF', padding: '24px', borderRadius: '14px', maxWidth: '480px', width: '90%' }}>
            <h3 style={{ margin: '0 0 10px 0', color: '#991B1B' }}>Reject Application</h3>
            <p style={{ margin: '0 0 16px 0', color: '#475569', fontSize: '0.9rem' }}>
              Provide the regulatory rejection reason for <strong>{rejectionModal.name}</strong>:
            </p>
            <textarea
              rows="3"
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Invalid medical license number or unverified accreditation."
              style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #CBD5E1', boxSizing: 'border-box' }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px' }}>
              <button
                onClick={() => setRejectionModal({ open: false, type: '', id: null, name: '' })}
                style={{ padding: '8px 16px', borderRadius: '6px', border: '1px solid #CBD5E1', background: '#FFF' }}
              >
                Cancel
              </button>
              <button
                onClick={() => handleVerify(rejectionModal.type, rejectionModal.id, 'REJECTED', rejectionReason)}
                style={{ padding: '8px 16px', borderRadius: '6px', border: 'none', background: '#DC2626', color: '#FFF', fontWeight: 600 }}
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* HOSPITALS TAB */}
      {activeTab === 'hospitals' && (
        <div>
          {pendingHospitals.length > 0 && (
            <div style={{ marginBottom: '32px' }}>
              <h3 style={{ color: '#EA580C', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                ⏳ Pending Hospital Applications ({pendingHospitals.length})
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {pendingHospitals.map((h) => (
                  <div key={h.id} style={{ backgroundColor: '#FFF7ED', border: '1px solid #FDBA74', padding: '20px', borderRadius: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                      <div>
                        <h4 style={{ margin: 0, fontSize: '1.15rem', color: '#0F172A' }}>🏥 {h.hospital_name}</h4>
                        <p style={{ margin: '4px 0 0 0', color: '#64748B', fontSize: '0.9rem' }}>
                          License: <code>{h.license_number}</code> | Type: <strong>{h.hospital_type || 'General'}</strong>
                        </p>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          onClick={() => handleVerify('hospital', h.id, 'VERIFIED')}
                          style={{
                            backgroundColor: '#16A34A',
                            color: 'white',
                            border: 'none',
                            padding: '9px 16px',
                            borderRadius: '8px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                          }}
                        >
                          <CheckCircle2 size={16} /> Approve Hospital
                        </button>
                        <button
                          onClick={() => setRejectionModal({ open: true, type: 'hospital', id: h.id, name: h.hospital_name })}
                          style={{
                            backgroundColor: '#DC2626',
                            color: 'white',
                            border: 'none',
                            padding: '9px 16px',
                            borderRadius: '8px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px'
                          }}
                        >
                          <XCircle size={16} /> Reject
                        </button>
                      </div>
                    </div>
                    <div style={{ marginTop: '10px', fontSize: '0.85rem', color: '#475569' }}>
                      📍 <strong>Location:</strong> {h.city} {h.address && `(${h.address})`} | 📞 <strong>Contact:</strong> {h.contact_person} ({h.phone})
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <h3 style={{ color: '#0F172A', marginBottom: '14px' }}>✅ Verified Hospital Network ({verifiedHospitals.length})</h3>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #E2E8F0', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#F8FAFC', textTransform: 'uppercase', fontSize: '0.75rem', color: '#64748B' }}>
                  <th style={{ padding: '14px 16px', textAlign: 'left' }}>Hospital Name</th>
                  <th style={{ padding: '14px 16px', textAlign: 'left' }}>License</th>
                  <th style={{ padding: '14px 16px', textAlign: 'left' }}>City</th>
                  <th style={{ padding: '14px 16px', textAlign: 'left' }}>Type</th>
                  <th style={{ padding: '14px 16px', textAlign: 'left' }}>Phone</th>
                  <th style={{ padding: '14px 16px', textAlign: 'left' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {verifiedHospitals.length === 0 ? (
                  <tr>
                    <td colSpan="6" style={{ padding: '30px', textAlign: 'center', color: '#94A3B8' }}>
                      No verified hospitals registered yet.
                    </td>
                  </tr>
                ) : (
                  verifiedHospitals.map((h) => (
                    <tr key={h.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '14px 16px', fontWeight: 600 }}>{h.hospital_name}</td>
                      <td style={{ padding: '14px 16px' }}><code>{h.license_number}</code></td>
                      <td style={{ padding: '14px 16px' }}>{h.city}</td>
                      <td style={{ padding: '14px 16px' }}>{h.hospital_type || 'General'}</td>
                      <td style={{ padding: '14px 16px' }}>{h.phone}</td>
                      <td style={{ padding: '14px 16px' }}>
                        <span style={{ backgroundColor: '#DCFCE7', color: '#166534', padding: '4px 10px', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: 800 }}>
                          VERIFIED
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* BLOOD BANKS TAB */}
      {activeTab === 'blood_banks' && (
        <div>
          {pendingBloodBanks.length > 0 && (
            <div style={{ marginBottom: '32px' }}>
              <h3 style={{ color: '#EA580C', marginBottom: '14px' }}>⏳ Pending Blood Bank Applications ({pendingBloodBanks.length})</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {pendingBloodBanks.map((b) => (
                  <div key={b.id} style={{ backgroundColor: '#FFF7ED', border: '1px solid #FDBA74', padding: '20px', borderRadius: '12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                      <div>
                        <h4 style={{ margin: 0, fontSize: '1.15rem' }}>🩸 {b.name}</h4>
                        <p style={{ margin: '4px 0 0 0', color: '#64748B', fontSize: '0.9rem' }}>
                          License: <code>{b.license_number || 'N/A'}</code> | City: {b.city}
                        </p>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          onClick={() => handleVerify('blood_bank', b.id, 'VERIFIED')}
                          style={{ backgroundColor: '#16A34A', color: 'white', border: 'none', padding: '9px 16px', borderRadius: '8px', fontWeight: 700, cursor: 'pointer' }}
                        >
                          Approve Blood Bank
                        </button>
                        <button
                          onClick={() => setRejectionModal({ open: true, type: 'blood_bank', id: b.id, name: b.name })}
                          style={{ backgroundColor: '#DC2626', color: 'white', border: 'none', padding: '9px 16px', borderRadius: '8px', fontWeight: 700, cursor: 'pointer' }}
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <h3 style={{ color: '#0F172A', marginBottom: '14px' }}>✅ Verified Blood Banks Network ({verifiedBloodBanks.length})</h3>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #E2E8F0', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#F8FAFC', textTransform: 'uppercase', fontSize: '0.75rem', color: '#64748B' }}>
                  <th style={{ padding: '14px 16px', textAlign: 'left' }}>Blood Bank Name</th>
                  <th style={{ padding: '14px 16px', textAlign: 'left' }}>License</th>
                  <th style={{ padding: '14px 16px', textAlign: 'left' }}>City</th>
                  <th style={{ padding: '14px 16px', textAlign: 'left' }}>Phone</th>
                  <th style={{ padding: '14px 16px', textAlign: 'left' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {verifiedBloodBanks.length === 0 ? (
                  <tr>
                    <td colSpan="5" style={{ padding: '30px', textAlign: 'center', color: '#94A3B8' }}>
                      No verified blood banks registered yet.
                    </td>
                  </tr>
                ) : (
                  verifiedBloodBanks.map((b) => (
                    <tr key={b.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '14px 16px', fontWeight: 600 }}>{b.name}</td>
                      <td style={{ padding: '14px 16px' }}><code>{b.license_number || 'N/A'}</code></td>
                      <td style={{ padding: '14px 16px' }}>{b.city}</td>
                      <td style={{ padding: '14px 16px' }}>{b.phone}</td>
                      <td style={{ padding: '14px 16px' }}>
                        <span style={{ backgroundColor: '#DCFCE7', color: '#166534', padding: '4px 10px', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: 800 }}>
                          VERIFIED
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* AUDIT LOGS TAB */}
      {activeTab === 'audit_logs' && (
        <div>
          <h3 style={{ color: '#0F172A', marginBottom: '14px' }}>🛡️ Immutable Regulatory Audit Trail</h3>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #E2E8F0', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#F8FAFC', textTransform: 'uppercase', fontSize: '0.75rem', color: '#64748B' }}>
                  <th style={{ padding: '14px 16px', textAlign: 'left' }}>Timestamp</th>
                  <th style={{ padding: '14px 16px', textAlign: 'left' }}>Action</th>
                  <th style={{ padding: '14px 16px', textAlign: 'left' }}>Entity</th>
                  <th style={{ padding: '14px 16px', textAlign: 'left' }}>Details</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan="4" style={{ padding: '30px', textAlign: 'center', color: '#94A3B8' }}>
                      No audit records logged yet.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log) => (
                    <tr key={log.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '14px 16px', fontSize: '0.85rem', color: '#64748B' }}>
                        {new Date(log.timestamp).toLocaleString()}
                      </td>
                      <td style={{ padding: '14px 16px' }}>
                        <span style={{ backgroundColor: '#F1F5F9', color: '#334155', padding: '3px 8px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 700 }}>
                          {log.action}
                        </span>
                      </td>
                      <td style={{ padding: '14px 16px', fontSize: '0.85rem' }}>
                        {log.entity_type} #{log.entity_id}
                      </td>
                      <td style={{ padding: '14px 16px', fontSize: '0.85rem', color: '#334155' }}>
                        {log.details || '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default HospitalVerification;
