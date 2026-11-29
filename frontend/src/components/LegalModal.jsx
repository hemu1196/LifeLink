import React from 'react';
import { X, ShieldCheck, FileText } from 'lucide-react';

export const LegalModal = ({ isOpen, onClose, type }) => {
  if (!isOpen) return null;

  const isPrivacy = type === 'privacy';

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(15, 23, 42, 0.65)',
      backdropFilter: 'blur(4px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '20px'
    }}>
      <div style={{
        backgroundColor: '#FFFFFF',
        borderRadius: '16px',
        width: '100%',
        maxWidth: '750px',
        maxHeight: '85vh',
        overflowY: 'auto',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        display: 'flex',
        flexDirection: 'column'
      }}>
        {/* Header */}
        <div style={{
          padding: '20px 24px',
          borderBottom: '1px solid #E2E8F0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {isPrivacy ? <ShieldCheck size={24} color="#DC2626" /> : <FileText size={24} color="#DC2626" />}
            <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0F172A' }}>
              {isPrivacy ? 'LifeLink Privacy & Data Protection Policy' : 'LifeLink Terms of Service & Medical Disclaimer'}
            </h2>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: '#64748B',
              cursor: 'pointer',
              padding: '4px',
              borderRadius: '6px'
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: '24px', color: '#334155', lineHeight: 1.65, fontSize: '0.95rem' }}>
          {isPrivacy ? (
            <div>
              <p style={{ fontWeight: 600, color: '#0F172A' }}>Effective Date: October 2026</p>
              
              <h4 style={{ color: '#0F172A', marginTop: '16px', marginBottom: '8px' }}>1. Patient Anonymity & Medical Privacy</h4>
              <p>
                LifeLink enforces strict zero-knowledge public displays for medical patients. Under no circumstances are patient names, diagnoses, clinical notes, or ward room numbers published on the public Emergency Board. All emergency requests are referenced solely by pseudonymized identifiers (e.g., PT1025).
              </p>

              <h4 style={{ color: '#0F172A', marginTop: '16px', marginBottom: '8px' }}>2. Donor Contact Confidentiality</h4>
              <p>
                Donor personal contact details (phone numbers, full names) are never exposed to the public. Contact information is transmitted exclusively to the verified hospital staff that published the emergency request, and only after the donor explicitly clicks "I Can Donate".
              </p>

              <h4 style={{ color: '#0F172A', marginTop: '16px', marginBottom: '8px' }}>3. Security & Cryptographic Hashing</h4>
              <p>
                All passwords are encrypted with the Argon2id memory-hard hashing standard. System authentication is governed by JSON Web Tokens with ephemeral signatures. All database communication with PostgreSQL is protected via TLS in transit.
              </p>

              <h4 style={{ color: '#0F172A', marginTop: '16px', marginBottom: '8px' }}>4. Organization Verification Records</h4>
              <p>
                Hospitals and Blood Banks submit valid accreditation license numbers. Audit trails track administrator verification events, approvals, and inventory changes for regulatory compliance.
              </p>
            </div>
          ) : (
            <div>
              <p style={{ fontWeight: 600, color: '#0F172A' }}>Effective Date: October 2026</p>

              <h4 style={{ color: '#0F172A', marginTop: '16px', marginBottom: '8px' }}>1. Platform Purpose & Scope</h4>
              <p>
                LifeLink is an emergency blood coordination infrastructure platform that bridges voluntary donors, verified hospitals, and licensed blood banks. LifeLink does not store, process, or sell human blood or blood components directly.
              </p>

              <h4 style={{ color: '#0F172A', marginTop: '16px', marginBottom: '8px' }}>2. Medical & Clinical Disclaimer</h4>
              <p>
                Compatibility algorithms (ABO/Rh cellular and plasma matrices) and donation interval calculations are provided for logistical screening only. All blood transfusions, pre-donation medical examinations, infectious disease tests, cross-matching, and clinical safety determinations remain the sole legal responsibility of the administering hospital or blood bank. Final donor eligibility and transfusion compatibility must be determined by qualified medical professionals.
              </p>

              <h4 style={{ color: '#0F172A', marginTop: '16px', marginBottom: '8px' }}>3. Voluntary Non-Remunerated Donation</h4>
              <p>
                In compliance with World Health Organization (WHO) and National Blood Transfusion Council regulations, commercial sale or purchase of blood is strictly prohibited. Donors act voluntarily and without commercial consideration.
              </p>

              <h4 style={{ color: '#0F172A', marginTop: '16px', marginBottom: '8px' }}>4. Verified Organization Obligations</h4>
              <p>
                Hospitals and blood banks agree to provide true, valid licensing details. Providing fraudulent licensing credentials results in permanent account revocation and reporting to medical licensing authorities.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding: '16px 24px',
          borderTop: '1px solid #E2E8F0',
          display: 'flex',
          justifyContent: 'flex-end',
          backgroundColor: '#F8FAFC',
          borderBottomLeftRadius: '16px',
          borderBottomRightRadius: '16px'
        }}>
          <button
            onClick={onClose}
            style={{
              backgroundColor: '#DC2626',
              color: 'white',
              border: 'none',
              padding: '8px 20px',
              borderRadius: '8px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            I Understand
          </button>
        </div>
      </div>
    </div>
  );
};
