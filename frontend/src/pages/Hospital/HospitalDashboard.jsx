import React, { useState, useEffect } from 'react';
import { hospitalAPI } from '../../services/api';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import { Link, useNavigate } from 'react-router-dom';
import { PlusCircle, ShieldAlert, CheckCircle, Clock, AlertTriangle, Users, Droplets } from 'lucide-react';

export const HospitalDashboard = () => {
  const [data, setData] = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const [dashRes, reqsRes] = await Promise.all([
          hospitalAPI.getDashboard(),
          hospitalAPI.getRequests()
        ]);
        setData(dashRes.data);
        setRequests(reqsRes.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading) return <LoadingSpinner text="Loading hospital portal..." />;

  const isVerified = data?.verification_status === 'VERIFIED';

  return (
    <div style={{ maxWidth: '1150px', margin: '0 auto' }}>
      {/* Verification Notice if Pending */}
      {!isVerified && (
        <div style={{
          backgroundColor: '#FFF7ED',
          border: '1px solid #FDBA74',
          borderRadius: '12px',
          padding: '16px 20px',
          marginBottom: '24px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          color: '#9A3412'
        }}>
          <AlertTriangle size={24} color="#EA580C" />
          <div>
            <strong>Account Verification Pending:</strong> Your hospital credentials are currently under administrative review. Once verified by system administrators, you will be authorized to publish emergency requirements to the Live Emergency Board.
          </div>
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.8rem', color: '#0F172A', fontWeight: 800 }}>
            🏥 {data?.hospital_name}
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
            <span style={{
              backgroundColor: isVerified ? '#DCFCE7' : '#FEF3C7',
              color: isVerified ? '#166534' : '#92400E',
              padding: '3px 10px',
              borderRadius: '9999px',
              fontSize: '0.75rem',
              fontWeight: 800,
              textTransform: 'uppercase'
            }}>
              ● {data?.verification_status}
            </span>
            <span style={{ fontSize: '0.85rem', color: '#64748B' }}>Verified Hospital Management Portal</span>
          </div>
        </div>

        <button
          onClick={() => navigate('/hospital/create-request')}
          disabled={!isVerified}
          style={{
            backgroundColor: isVerified ? '#DC2626' : '#94A3B8',
            color: 'white',
            border: 'none',
            padding: '12px 22px',
            borderRadius: '9px',
            fontWeight: 700,
            cursor: isVerified ? 'pointer' : 'not-allowed',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: isVerified ? '0 4px 6px -1px rgba(220, 38, 38, 0.3)' : 'none'
          }}
        >
          <PlusCircle size={18} /> + Create Emergency Blood Request
        </button>
      </div>

      {/* 4 Metric Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '18px', marginBottom: '32px' }}>
        <div style={{ backgroundColor: '#FFFFFF', padding: '22px', borderRadius: '14px', border: '1px solid #E2E8F0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Active Requests</div>
          <div style={{ fontSize: '2.5rem', fontWeight: 900, color: '#0F172A', marginTop: '4px' }}>{data?.active_requests_count}</div>
          <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '4px' }}>Currently published</div>
        </div>

        <div style={{ backgroundColor: '#FFFFFF', padding: '22px', borderRadius: '14px', border: '1px solid #E2E8F0', borderLeft: '5px solid #DC2626', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#DC2626', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Critical Requests</div>
          <div style={{ fontSize: '2.5rem', fontWeight: 900, color: '#DC2626', marginTop: '4px' }}>{data?.critical_requests_count}</div>
          <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '4px' }}>Require immediate donor response</div>
        </div>

        <div style={{ backgroundColor: '#FFFFFF', padding: '22px', borderRadius: '14px', border: '1px solid #E2E8F0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Donors Responded</div>
          <div style={{ fontSize: '2.5rem', fontWeight: 900, color: '#2563EB', marginTop: '4px' }}>{data?.donors_responded_count}</div>
          <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '4px' }}>
            <Link to="/hospital/responses" style={{ color: '#2563EB', textDecoration: 'none', fontWeight: 600 }}>Review responses →</Link>
          </div>
        </div>

        <div style={{ backgroundColor: '#FFFFFF', padding: '22px', borderRadius: '14px', border: '1px solid #E2E8F0', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Requests Fulfilled</div>
          <div style={{ fontSize: '2.5rem', fontWeight: 900, color: '#16A34A', marginTop: '4px' }}>{data?.requests_fulfilled_count}</div>
          <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '4px' }}>Successfully matched & received</div>
        </div>
      </div>

      {/* Recent Requests Table */}
      <div style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', border: '1px solid #E2E8F0', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
        <div style={{ padding: '18px 22px', borderBottom: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#0F172A' }}>📋 Published Emergency Blood Requests</h3>
          <Link to="/hospital/manage-requests" style={{ color: '#DC2626', fontWeight: 600, fontSize: '0.9rem', textDecoration: 'none' }}>
            Manage All Requests →
          </Link>
        </div>

        {requests.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#94A3B8' }}>
            No blood requests published yet. Click <strong>+ Create Emergency Blood Request</strong> to publish your first requirement.
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#F8FAFC', textTransform: 'uppercase', fontSize: '0.75rem', color: '#64748B' }}>
                <th style={{ padding: '14px 18px', textAlign: 'left' }}>Patient Ref</th>
                <th style={{ padding: '14px 18px', textAlign: 'left' }}>Blood Group</th>
                <th style={{ padding: '14px 18px', textAlign: 'left' }}>Units</th>
                <th style={{ padding: '14px 18px', textAlign: 'left' }}>Priority</th>
                <th style={{ padding: '14px 18px', textAlign: 'left' }}>Required By</th>
                <th style={{ padding: '14px 18px', textAlign: 'left' }}>Status</th>
                <th style={{ padding: '14px 18px', textAlign: 'left' }}>Responses</th>
              </tr>
            </thead>
            <tbody>
              {requests.slice(0, 6).map((req) => (
                <tr key={req.id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                  <td style={{ padding: '14px 18px', fontWeight: 700 }}>
                    <code>{req.patient_reference}</code>
                  </td>
                  <td style={{ padding: '14px 18px', fontWeight: 800, color: '#DC2626' }}>
                    🩸 {req.blood_group} ({req.component_type || 'WHOLE_BLOOD'})
                  </td>
                  <td style={{ padding: '14px 18px' }}>
                    {req.units_fulfilled || 0} / {req.units_required}
                  </td>
                  <td style={{ padding: '14px 18px' }}>
                    <span style={{
                      backgroundColor: req.priority === 'CRITICAL' ? '#FEF2F2' : req.priority === 'URGENT' ? '#FFF7ED' : '#F0FDF4',
                      color: req.priority === 'CRITICAL' ? '#DC2626' : req.priority === 'URGENT' ? '#EA580C' : '#16A34A',
                      padding: '3px 8px',
                      borderRadius: '6px',
                      fontSize: '0.75rem',
                      fontWeight: 800
                    }}>
                      {req.priority}
                    </span>
                  </td>
                  <td style={{ padding: '14px 18px', fontSize: '0.85rem', color: '#64748B' }}>
                    {req.required_date}
                  </td>
                  <td style={{ padding: '14px 18px' }}>
                    <span style={{
                      backgroundColor: req.status === 'ACTIVE' ? '#EFF6FF' : req.status === 'FULFILLED' ? '#DCFCE7' : '#F1F5F9',
                      color: req.status === 'ACTIVE' ? '#2563EB' : req.status === 'FULFILLED' ? '#166534' : '#64748B',
                      padding: '3px 8px',
                      borderRadius: '6px',
                      fontSize: '0.75rem',
                      fontWeight: 700
                    }}>
                      {req.status}
                    </span>
                  </td>
                  <td style={{ padding: '14px 18px' }}>
                    <Link
                      to="/hospital/responses"
                      style={{
                        backgroundColor: '#F1F5F9',
                        color: '#334155',
                        padding: '4px 10px',
                        borderRadius: '6px',
                        textDecoration: 'none',
                        fontSize: '0.8rem',
                        fontWeight: 700
                      }}
                    >
                      {req.response_count || 0} donor(s) →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default HospitalDashboard;
