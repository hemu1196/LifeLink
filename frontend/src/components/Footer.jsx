import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShieldCheck, MapPin, Phone, Mail, Award } from 'lucide-react';
import { LegalModal } from './LegalModal';

export const Footer = () => {
  const [modalType, setModalType] = useState(null);

  return (
    <footer style={{
      backgroundColor: '#0F172A',
      color: '#94A3B8',
      borderTop: '1px solid #1E293B',
      marginTop: 'auto',
      padding: '48px 24px 24px 24px'
    }}>
      <div style={{ maxWidth: '1150px', margin: '0 auto' }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '36px',
          marginBottom: '40px'
        }}>
          {/* Column 1: Brand & Mission */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#FFFFFF', marginBottom: '14px' }}>
              <div style={{
                backgroundColor: '#DC2626',
                color: 'white',
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Heart size={18} fill="white" />
              </div>
              <span style={{ fontSize: '1.25rem', fontWeight: 800, letterSpacing: '-0.02em' }}>LifeLink</span>
            </div>
            <p style={{ fontSize: '0.9rem', lineHeight: 1.6, color: '#94A3B8', margin: '0 0 16px 0' }}>
              Smart blood donor and hospital coordination system connecting verified healthcare facilities with compatible voluntary donors across cities.
            </p>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', backgroundColor: '#1E293B', padding: '6px 12px', borderRadius: '8px', fontSize: '0.8rem', color: '#E2E8F0' }}>
              <ShieldCheck size={16} color="#22C55E" /> Voluntary Donation Coordination Protocol
            </div>
          </div>

          {/* Column 2: Emergency Navigation */}
          <div>
            <h4 style={{ color: '#FFFFFF', fontSize: '0.95rem', fontWeight: 700, margin: '0 0 16px 0', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Emergency Operations
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.9rem' }}>
              <li>
                <Link to="/" style={{ color: '#94A3B8', textDecoration: 'none', transition: 'color 0.15s' }}>
                  Live Emergency Board
                </Link>
              </li>
              <li>
                <Link to="/map" style={{ color: '#94A3B8', textDecoration: 'none', transition: 'color 0.15s' }}>
                  Geographic Map View
                </Link>
              </li>
              <li>
                <Link to="/smart-match" style={{ color: '#94A3B8', textDecoration: 'none', transition: 'color 0.15s' }}>
                  Smart Compatibility Engine
                </Link>
              </li>
              <li>
                <Link to="/analytics" style={{ color: '#94A3B8', textDecoration: 'none', transition: 'color 0.15s' }}>
                  Transfusion Analytics Telemetry
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Portals */}
          <div>
            <h4 style={{ color: '#FFFFFF', fontSize: '0.95rem', fontWeight: 700, margin: '0 0 16px 0', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Healthcare Portals
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.9rem' }}>
              <li>
                <Link to="/register" style={{ color: '#94A3B8', textDecoration: 'none', transition: 'color 0.15s' }}>
                  Voluntary Donor Registration
                </Link>
              </li>
              <li>
                <Link to="/hospital/dashboard" style={{ color: '#94A3B8', textDecoration: 'none', transition: 'color 0.15s' }}>
                  Hospital Emergency Portal
                </Link>
              </li>
              <li>
                <Link to="/blood-bank/dashboard" style={{ color: '#94A3B8', textDecoration: 'none', transition: 'color 0.15s' }}>
                  Licensed Blood Bank Portal
                </Link>
              </li>
              <li>
                <Link to="/login" style={{ color: '#94A3B8', textDecoration: 'none', transition: 'color 0.15s' }}>
                  Portal Sign In
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Standards & Contact */}
          <div>
            <h4 style={{ color: '#FFFFFF', fontSize: '0.95rem', fontWeight: 700, margin: '0 0 16px 0', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Compliance & Security
            </h4>
            <p style={{ fontSize: '0.85rem', lineHeight: 1.5, color: '#94A3B8', margin: '0 0 12px 0' }}>
              Security architecture with Argon2id cryptographic hashing, PostgreSQL RDBMS persistence, and RBAC authorization barriers.
            </p>
            <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
              <button
                type="button"
                onClick={() => setModalType('privacy')}
                style={{
                  background: 'none',
                  border: '1px solid #334155',
                  color: '#CBD5E1',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  fontSize: '0.8rem',
                  cursor: 'pointer'
                }}
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => setModalType('terms')}
                style={{
                  background: 'none',
                  border: '1px solid #334155',
                  color: '#CBD5E1',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  fontSize: '0.8rem',
                  cursor: 'pointer'
                }}
              >
                Terms of Use
              </button>
            </div>
          </div>
        </div>

        {/* Medical Disclaimer Banner */}
        <div style={{
          backgroundColor: '#1E293B',
          borderRadius: '10px',
          padding: '14px 18px',
          marginBottom: '28px',
          fontSize: '0.8rem',
          lineHeight: 1.55,
          color: '#94A3B8',
          borderLeft: '4px solid #DC2626'
        }}>
          <strong style={{ color: '#F87171' }}>⚠️ Medical & Clinical Disclaimer:</strong> LifeLink is a logistical emergency coordination aid. Automated compatibility screening and recovery calculators are decision-support estimates and do NOT constitute clinical advice. Final donor suitability, mandatory pathogen testing, and biological cross-matching must be performed and confirmed by qualified healthcare professionals at accredited blood centers.
        </div>

        {/* Bottom Bar */}
        <div style={{
          borderTop: '1px solid #1E293B',
          paddingTop: '20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          fontSize: '0.85rem',
          color: '#64748B'
        }}>
          <div>
            © 2026 LifeLink Emergency Blood Network. Built for public health resilience.
          </div>
          <div style={{ display: 'flex', gap: '16px' }}>
            <span>Zero Commercialization Guarantee</span>
            <span>•</span>
            <span>Verified Facilities Only</span>
          </div>
        </div>
      </div>

      <LegalModal
        isOpen={Boolean(modalType)}
        onClose={() => setModalType(null)}
        type={modalType}
      />
    </footer>
  );
};
