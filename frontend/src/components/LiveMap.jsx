import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix the default leaflet marker icons
delete L.Icon.Default.prototype._getIconUrl;

const selfIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const targetIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-violet.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// Helper component to auto-pan map when coordinates change
function LiveUpdater({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center && center[0] && center[1]) {
      map.setView(center, map.getZoom());
    }
  }, [center, map]);
  return null;
}

export default function LiveMap({ myLocation, targetLocation, myUsername, targetUsername }) {
  const defaultCenter = [0, 0];
  const isValidCenter = myLocation && myLocation.lat && myLocation.lng;
  const center = isValidCenter ? [myLocation.lat, myLocation.lng] : defaultCenter;

  return (
    <div className="glass-panel" style={{ padding: '1rem', marginTop: '2rem' }}>
      <MapContainer 
        center={center} 
        zoom={isValidCenter ? 13 : 2} 
        style={{ height: '350px', width: '100%', borderRadius: '16px' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://carto.com/">CartoDB</a>'
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
        />
        <LiveUpdater center={center} />
        
        {myLocation && myLocation.lat && (
          <Marker position={[myLocation.lat, myLocation.lng]} icon={selfIcon}>
            <Popup>You ({myUsername || 'Me'})</Popup>
          </Marker>
        )}

        {targetLocation && targetLocation.lat && (
          <Marker position={[targetLocation.lat, targetLocation.lng]} icon={targetIcon}>
            <Popup>{targetUsername || 'Target User'}</Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
}
