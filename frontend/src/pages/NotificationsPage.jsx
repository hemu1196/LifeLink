import React, { useState, useEffect } from 'react';
import { notificationsAPI } from '../services/api';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { Bell, Check, CheckCheck } from 'lucide-react';

export const NotificationsPage = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifs = async () => {
    try {
      const res = await notificationsAPI.getNotifications();
      setNotifications(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifs();
  }, []);

  const handleMarkRead = async (id) => {
    try {
      await notificationsAPI.markAsRead(id);
      fetchNotifs();
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationsAPI.markAllAsRead();
      fetchNotifs();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <LoadingSpinner text="Fetching notification alerts..." />;

  const unreadCount = notifications.filter(n => n.read_status === 0).length;

  return (
    <div style={{ maxWidth: '850px', margin: '0 auto', padding: '10px 0' }}>
      <div style={{
        background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
        color: 'white',
        padding: '30px',
        borderRadius: '16px',
        marginBottom: '25px',
        boxShadow: '0 10px 20px -5px rgba(5, 150, 105, 0.3)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '2.2rem', fontWeight: 800 }}>🔔 IN-APP NOTIFICATIONS</h1>
          <p style={{ margin: '6px 0 0 0', color: '#D1FAE5' }}>
            Real-time alerts for emergency blood requests, donor responses & donation updates.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            style={{
              backgroundColor: 'rgba(255,255,255,0.2)',
              color: 'white',
              border: '1px solid rgba(255,255,255,0.4)',
              padding: '8px 16px',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <CheckCheck size={16} /> Mark All as Read ({unreadCount})
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div style={{ backgroundColor: '#FFFFFF', padding: '40px', textAlign: 'center', borderRadius: '14px', border: '1px solid #E2E8F0' }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '8px' }}>🎉</div>
          <h3 style={{ margin: 0, color: '#0F172A' }}>You have no notifications right now</h3>
          <p style={{ color: '#64748B', margin: '6px 0 0 0' }}>All clear! You will be alerted when matching emergency requests arise.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {notifications.map((n) => (
            <div
              key={n.id}
              style={{
                backgroundColor: n.read_status === 0 ? '#FEF2F2' : '#FFFFFF',
                border: n.read_status === 0 ? '1px solid #FCA5A5' : '1px solid #E2E8F0',
                padding: '18px 20px',
                borderRadius: '12px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                boxShadow: '0 2px 4px rgba(0,0,0,0.02)'
              }}
            >
              <div style={{ maxWidth: '80%' }}>
                <h4 style={{ margin: '0 0 4px 0', color: '#0F172A', fontSize: '1rem', fontWeight: 700 }}>
                  {n.title}
                </h4>
                <p style={{ margin: 0, color: '#334155', fontSize: '0.9rem', lineHeight: 1.4 }}>
                  {n.message}
                </p>
                <small style={{ color: '#64748B', marginTop: '6px', display: 'block', fontSize: '0.75rem' }}>
                  {n.created_at ? new Date(n.created_at).toLocaleString() : 'Just now'}
                </small>
              </div>

              {n.read_status === 0 ? (
                <button
                  onClick={() => handleMarkRead(n.id)}
                  style={{
                    backgroundColor: '#FFFFFF',
                    color: '#DC2626',
                    border: '1px solid #FCA5A5',
                    padding: '6px 12px',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <Check size={14} /> Mark Read
                </button>
              ) : (
                <span style={{ fontSize: '0.75rem', color: '#94A3B8', fontWeight: 600 }}>Read</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default NotificationsPage;
