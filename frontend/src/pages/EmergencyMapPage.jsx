import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { emergencyBoardAPI } from '../services/api';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { MapPin, Navigation, Building2, Droplet, AlertCircle, Phone, Clock, Layers } from 'lucide-react';
import { Link } from 'react-router-dom';

// Custom Map Pointers
const createCustomIcon = (color, emoji) => {
  return L.divIcon({
    className: 'custom-leaflet-marker',
    html: `
      <div style="
        background-color: ${color};
        color: white;
        width: 34px;
        height: 34px;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 6px -1px rgba(0,0,0,0.3);
        border: 2px solid white;
      ">
        <span style="transform: rotate(45deg); font-size: 14px;">${emoji}</span>
      </div>
    `,
    iconSize: [34, 34],
    iconAnchor: [17, 34],
    popupAnchor: [0, -30],
  });
};

const requestIcon = createCustomIcon('#DC2626', '🩸');
const hospitalIcon = createCustomIcon('#2563EB', '🏥');
const bloodBankIcon = createCustomIcon('#D97706', '💉');

// Map Recenter Helper Component
const RecenterMap = ({ center, zoom }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom);
  }, [center, zoom, map]);
  return null;
};

export const EmergencyMapPage = () => {
  const [markers, setMarkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('ALL'); // ALL, REQUESTS, HOSPITALS, BLOOD_BANKS
  const [mapCenter, setMapCenter] = useState([11.0168, 76.9558]); // Default center: Coimbatore
  const [zoomLevel, setZoomLevel] = useState(13);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState(null);

  const fetchMarkers = async () => {
    setLoading(true);
    try {
      const res = await emergencyBoardAPI.getMapMarkers(filterType);
      setMarkers(res.data);
    } catch (err) {
      console.error('Error fetching map markers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMarkers();
  }, [filterType]);

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser.');
      return;
    }
    setLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setMapCenter([position.coords.latitude, position.coords.longitude]);
        setZoomLevel(14);
        setLocating(false);
      },
      (error) => {
        setLocating(false);
        setLocationError('Could not retrieve current location. Using regional fallback.');
        setTimeout(() => setLocationError(null), 4000);
      },
      { timeout: 8000 }
    );
  };

  const getMarkerIcon = (type) => {
    switch (type) {
      case 'REQUEST': return requestIcon;
      case 'HOSPITAL': return hospitalIcon;
      case 'BLOOD_BANK': return bloodBankIcon;
      default: return hospitalIcon;
    }
  };

  const requestCount = markers.filter(m => m.type === 'REQUEST').length;
  const hospitalCount = markers.filter(m => m.type === 'HOSPITAL').length;
  const bbCount = markers.filter(m => m.type === 'BLOOD_BANK').length;

  return (
    <div style={{ maxWidth: '1150px', margin: '0 auto', padding: '10px 0' }}>
      {/* Header */}
      <div style={{
        background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
        color: 'white',
        padding: '28px 32px',
        borderRadius: '16px',
        marginBottom: '20px',
        boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', backgroundColor: 'rgba(255,255,255,0.1)', padding: '4px 10px', borderRadius: '9999px', fontSize: '0.8rem', fontWeight: 700, marginBottom: '8px' }}>
            <MapPin size={14} color="#DC2626" /> GEOGRAPHIC HEALTHCARE RADAR
          </div>
          <h1 style={{ margin: 0, fontSize: '2.2rem', fontWeight: 800 }}>🗺️ Live Emergency Healthcare Map</h1>
          <p style={{ margin: '6px 0 0 0', color: '#94A3B8', fontSize: '0.95rem' }}>
            Visual spatial radar mapping active blood emergencies, verified hospitals, and blood banks.
          </p>
        </div>

        <button
          onClick={handleLocateMe}
          disabled={locating}
          style={{
            backgroundColor: '#DC2626',
            color: 'white',
            border: 'none',
            padding: '10px 18px',
            borderRadius: '8px',
            fontWeight: 700,
            cursor: locating ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '0.9rem',
            boxShadow: '0 2px 4px rgba(220, 38, 38, 0.3)'
          }}
        >
          <Navigation size={16} /> {locating ? 'Locating...' : 'Locate Near Me'}
        </button>
      </div>

      {locationError && (
        <div style={{ padding: '12px 16px', backgroundColor: '#FEF2F2', border: '1px solid #FCA5A5', color: '#991B1B', borderRadius: '10px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <AlertCircle size={18} /> {locationError}
        </div>
      )}

      {/* Filter Toolbar */}
      <div style={{
        backgroundColor: '#FFFFFF',
        padding: '16px 20px',
        borderRadius: '12px',
        border: '1px solid #E2E8F0',
        marginBottom: '20px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '14px'
      }}>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {[
            { id: 'ALL', label: `All POIs (${markers.length})` },
            { id: 'REQUESTS', label: `🚨 Active Requests (${requestCount})` },
            { id: 'HOSPITALS', label: `🏥 Hospitals (${hospitalCount})` },
            { id: 'BLOOD_BANKS', label: `🩸 Blood Banks (${bbCount})` }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterType(tab.id)}
              style={{
                padding: '8px 16px',
                borderRadius: '8px',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: 'pointer',
                border: filterType === tab.id ? '2px solid #DC2626' : '1px solid #E2E8F0',
                backgroundColor: filterType === tab.id ? '#FEF2F2' : '#FFFFFF',
                color: filterType === tab.id ? '#DC2626' : '#475569'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div style={{ fontSize: '0.85rem', color: '#64748B' }}>
          Powered by <strong>OpenStreetMap</strong> & Leaflet
        </div>
      </div>

      {/* Map Container */}
      <div style={{
        backgroundColor: '#FFFFFF',
        borderRadius: '16px',
        border: '1px solid #E2E8F0',
        overflow: 'hidden',
        height: '580px',
        boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
        position: 'relative'
      }}>
        {loading ? (
          <div style={{ height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <LoadingSpinner text="Loading geographic map..." />
          </div>
        ) : (
          <MapContainer
            center={mapCenter}
            zoom={zoomLevel}
            scrollWheelZoom={true}
            style={{ width: '100%', height: '100%' }}
          >
            <RecenterMap center={mapCenter} zoom={zoomLevel} />
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {markers.map((poi) => (
              <Marker
                key={poi.id}
                position={[poi.lat, poi.lng]}
                icon={getMarkerIcon(poi.type)}
              >
                <Popup>
                  <div style={{ padding: '4px', minWidth: '220px' }}>
                    <div style={{
                      fontWeight: 800,
                      fontSize: '1rem',
                      color: poi.type === 'REQUEST' ? '#DC2626' : '#0F172A',
                      marginBottom: '4px'
                    }}>
                      {poi.title}
                    </div>

                    {poi.type === 'REQUEST' && (
                      <div>
                        <div style={{ fontSize: '0.85rem', color: '#475569', marginBottom: '2px' }}>
                          🏥 <strong>Hospital:</strong> {poi.hospital_name}
                        </div>
                        <div style={{ fontSize: '0.85rem', color: '#475569', marginBottom: '2px' }}>
                          📍 <strong>Location:</strong> {poi.location}
                        </div>
                        <div style={{ fontSize: '0.85rem', color: '#475569', marginBottom: '8px' }}>
                          🏷️ <strong>Ref:</strong> <code>{poi.patient_reference}</code>
                        </div>
                        <Link
                          to="/"
                          style={{
                            display: 'inline-block',
                            backgroundColor: '#DC2626',
                            color: 'white',
                            padding: '6px 12px',
                            borderRadius: '6px',
                            fontWeight: 700,
                            fontSize: '0.8rem',
                            textDecoration: 'none',
                            marginTop: '4px'
                          }}
                        >
                          View on Board & Respond →
                        </Link>
                      </div>
                    )}

                    {poi.type === 'HOSPITAL' && (
                      <div>
                        <div style={{ fontSize: '0.85rem', color: '#475569', marginBottom: '2px' }}>
                          📍 <strong>City:</strong> {poi.city}
                        </div>
                        <div style={{ fontSize: '0.85rem', color: '#475569', marginBottom: '2px' }}>
                          📞 <strong>Contact:</strong> {poi.phone}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: '#166534', backgroundColor: '#DCFCE7', padding: '2px 6px', borderRadius: '4px', display: 'inline-block', marginTop: '4px', fontWeight: 700 }}>
                          VERIFIED HOSPITAL
                        </div>
                      </div>
                    )}

                    {poi.type === 'BLOOD_BANK' && (
                      <div>
                        <div style={{ fontSize: '0.85rem', color: '#475569', marginBottom: '2px' }}>
                          📍 <strong>City:</strong> {poi.city}
                        </div>
                        <div style={{ fontSize: '0.85rem', color: '#475569', marginBottom: '2px' }}>
                          📞 <strong>Phone:</strong> {poi.phone}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: '#1E40AF', backgroundColor: '#DBEAFE', padding: '2px 6px', borderRadius: '4px', display: 'inline-block', marginTop: '4px', fontWeight: 700 }}>
                          VERIFIED BLOOD BANK
                        </div>
                      </div>
                    )}
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        )}
      </div>
    </div>
  );
};

export default EmergencyMapPage;
