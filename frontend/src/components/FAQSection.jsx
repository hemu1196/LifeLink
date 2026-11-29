import React, { useState } from 'react';
import { HelpCircle, ChevronDown } from 'lucide-react';

const FAQ_ITEMS = [
  {
    q: 'Who is eligible to register as a blood donor on LifeLink?',
    a: 'Any healthy individual between 18 and 65 years of age weighing at least 50 kg (110 lbs) can register. Donors must be free from active infectious diseases, not currently pregnant, and not have undergone major surgery or body tattooing within the preceding 6 months.'
  },
  {
    q: 'How does LifeLink safeguard patient privacy on the public Emergency Board?',
    a: 'LifeLink enforces strict zero-knowledge medical privacy. Patient names, private medical histories, and room numbers are never published. Emergency requirements display only anonymized reference codes (e.g. PT1025), required blood group, units, priority, and the verified hospital\'s official emergency coordination desk.'
  },
  {
    q: 'How are hospitals and blood banks verified before publishing emergency requests?',
    a: 'All medical institutions must supply their government-issued registration license number upon sign-up. Newly registered healthcare organizations are placed in PENDING status. Only upon formal administrative verification of their licensing credentials can an institution publish emergency blood requests or manage blood bank stock.'
  },
  {
    q: 'What happens when I click "I Can Donate" on an emergency blood requirement?',
    a: 'When you confirm that you can donate, your verified donor profile and direct contact details are transmitted securely to the requesting hospital\'s clinical dashboard. The hospital\'s emergency coordinator will reach out directly via phone to schedule your intake and donation.'
  },
  {
    q: 'What is the required waiting interval between successive blood donations?',
    a: 'Whole blood donations require a mandatory 90-day recovery interval. Platelet donations (apheresis) allow repeat donations after 7 days (up to 24 times annually). Plasma apheresis requires 28 days, and double red blood cell donations require 112 days.'
  },
  {
    q: 'Is LifeLink a commercial platform or does it sell blood?',
    a: 'No. LifeLink is a 100% non-commercial emergency healthcare infrastructure platform. In accordance with WHO standards and the National Blood Transfusion Council (NBTC), the commercial sale of blood is strictly illegal. LifeLink solely coordinates voluntary donors and certified hospitals to save lives.'
  }
];

export const FAQSection = () => {
  const [openIndex, setOpenIndex] = useState(0);

  const toggle = (index) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <div style={{ marginTop: '40px', marginBottom: '50px' }}>
      <div style={{ textAlign: 'center', marginBottom: '30px' }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          backgroundColor: '#F1F5F9',
          color: '#475569',
          padding: '6px 14px',
          borderRadius: '9999px',
          fontWeight: 700,
          fontSize: '0.85rem',
          marginBottom: '10px'
        }}>
          <HelpCircle size={16} /> FREQUENTLY ASKED QUESTIONS
        </div>
        <h2 style={{ fontSize: '2rem', fontWeight: 800, color: '#0F172A', margin: '0 0 10px 0' }}>
          Frequently Asked Questions
        </h2>
        <p style={{ color: '#64748B', maxWidth: '600px', margin: '0 auto', fontSize: '1rem' }}>
          Key facts about emergency response, medical privacy, verification, and donor safety.
        </p>
      </div>

      <div style={{ maxWidth: '850px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {FAQ_ITEMS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={idx}
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '12px',
                border: isOpen ? '1px solid #CBD5E1' : '1px solid #E2E8F0',
                boxShadow: isOpen ? '0 4px 6px -1px rgba(0,0,0,0.05)' : 'none',
                overflow: 'hidden',
                transition: 'all 0.2s ease'
              }}
            >
              <button
                type="button"
                onClick={() => toggle(idx)}
                style={{
                  width: '100%',
                  padding: '18px 22px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  textAlign: 'left'
                }}
              >
                <span style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0F172A' }}>
                  {item.q}
                </span>
                <ChevronDown
                  size={20}
                  color="#64748B"
                  style={{
                    transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                    transition: 'transform 0.2s ease'
                  }}
                />
              </button>
              {isOpen && (
                <div style={{
                  padding: '0 22px 20px 22px',
                  color: '#475569',
                  fontSize: '0.95rem',
                  lineHeight: 1.6,
                  borderTop: '1px solid #F1F5F9',
                  paddingTop: '14px'
                }}>
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
