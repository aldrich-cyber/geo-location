import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { Compass, Zap, MapPin, Search } from 'lucide-react';
import LiveMap from './components/LiveMap';

const SOCKET_SERVER_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

function App() {
  const [socket, setSocket] = useState(null);
  const [username, setUsername] = useState('');
  const [isJoined, setIsJoined] = useState(false);
  
  const [targetUsername, setTargetUsername] = useState('');
  
  const [myLocation, setMyLocation] = useState(null);
  const [targetLocation, setTargetLocation] = useState(null);
  const [distance, setDistance] = useState(null);
  
  const [isTracking, setIsTracking] = useState(false);
  const [errorStatus, setErrorStatus] = useState('');
  
  const watchIdRef = useRef(null);

  // Initialize Socket Connection
  useEffect(() => {
    const newSocket = io(SOCKET_SERVER_URL);
    setSocket(newSocket);

    newSocket.on('connect', () => {
      console.log('Connected to real-time server');
    });

    newSocket.on('distanceUpdate', (data) => {
      setDistance(data.distance);
      if (data.targetLocation) setTargetLocation(data.targetLocation);
      setErrorStatus('');
    });

    newSocket.on('targetNotFound', (data) => {
      setDistance(null);
      setTargetLocation(null);
      setErrorStatus(`User '${data.targetUsername}' is not online or sharing location.`);
    });
    
    // Someone broadcasted a location. If it's our target, get fresh distance.
    newSocket.on('locationUpdate', (data) => {
      if (document.targetUsernameRef === data.username) {
        requestDistanceCheck(newSocket, document.targetUsernameRef);
      }
    });

    return () => newSocket.disconnect();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update a document ref to hold targetUsername for the socket event closure
  useEffect(() => {
    document.targetUsernameRef = targetUsername;
  }, [targetUsername]);

  const handleJoin = (e) => {
    e.preventDefault();
    if (!username.trim() || !socket) return;
    socket.emit('join', { username });
    setIsJoined(true);
  };

  const toggleTracking = () => {
    if (isTracking) {
      if (watchIdRef.current !== null) {
         navigator.geolocation.clearWatch(watchIdRef.current);
         watchIdRef.current = null;
      }
      setIsTracking(false);
    } else {
      if (!('geolocation' in navigator)) {
        setErrorStatus('Geolocation is not supported by your browser');
        return;
      }

      setIsTracking(true);
      
      const success = (position) => {
        const { latitude, longitude } = position.coords;
        setMyLocation({ lat: latitude, lng: longitude });
        
        if (socket && isJoined) {
          socket.emit('updateLocation', { username, lat: latitude, lng: longitude });
        }
        
        // Auto-request distance if we have a target
        if (targetUsername && socket && isJoined) {
          requestDistanceCheck(socket, targetUsername);
        }
      };
      
      const error = (err) => {
        setIsTracking(false);
        setErrorStatus(`GPS Error: ${err.message}`);
      };

      // Watch position continuously
      watchIdRef.current = navigator.geolocation.watchPosition(success, error, {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      });
    }
  };

  const requestDistanceCheck = (activeSocket, tUser) => {
    activeSocket.emit('requestDistance', { targetUsername: tUser });
  };

  const handleCheckDistance = (e) => {
    e.preventDefault();
    if (!targetUsername.trim() || !socket || !isJoined) return;
    requestDistanceCheck(socket, targetUsername);
  };

  if (!isJoined) {
    return (
      <div className="app-container" style={{ maxWidth: '400px' }}>
        <header>
          <h1>Tracker</h1>
          <p className="subtitle">Real-Time Distance Hub</p>
        </header>

        <form onSubmit={handleJoin} className="glass-panel">
          <h2 className="panel-title"><Zap size={24} color="var(--accent-blue)" /> Identity</h2>
          
          <div className="input-group">
            <label>Choose a unique Tracker ID</label>
            <input 
              type="text" 
              className="input-field" 
              placeholder="e.g. GhostRider" 
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>
          
          <button type="submit" className="btn-primary">Enter Network</button>
        </form>
      </div>
    );
  }

  return (
    <div className="app-container">
      <header>
        <h1>Tracker</h1>
        <p className="subtitle">Logged in as <strong style={{color: 'var(--accent-purple)'}}>{username}</strong></p>
      </header>

      {errorStatus && (
        <div style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#f87171', padding: '1rem', borderRadius: '12px', marginBottom: '2rem', textAlign: 'center', border: '1px solid rgba(239,68,68,0.3)' }}>
          {errorStatus}
        </div>
      )}

      <div className="grid-2">
        {/* Left Column: My Status */}
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column' }}>
          <h2 className="panel-title"><MapPin size={24} color="var(--accent-blue)" /> My Location</h2>
          <div className="input-group" style={{ flexGrow: 1, justifyContent: 'center' }}>
            <p style={{ color: 'var(--text-muted)' }}>
              {myLocation 
                ? `GPS Active: ${myLocation.lat.toFixed(4)}, ${myLocation.lng.toFixed(4)}` 
                : 'GPS Inactive. Start sharing to transmit.'}
            </p>
          </div>
          <button 
            type="button" 
            className={`btn-primary ${isTracking ? 'btn-danger' : ''}`}
            onClick={toggleTracking}
          >
            {isTracking ? 'Stop Broadcasting' : 'Share My Location'}
          </button>
        </div>

        {/* Right Column: Distance Check */}
        <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column' }}>
          <h2 className="panel-title"><Search size={24} color="var(--accent-purple)" /> Find Distance</h2>
          <form onSubmit={handleCheckDistance} style={{ flexGrow: 1 }}>
            <div className="input-group">
              <label>Target User ID</label>
              <input 
                type="text" 
                className="input-field" 
                placeholder="Who are we tracking?" 
                value={targetUsername}
                onChange={(e) => setTargetUsername(e.target.value)}
              />
            </div>
            
            <button type="submit" className="btn-primary" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-glass)', boxShadow: 'none' }}>
              Calculate Distance
            </button>
          </form>
        </div>
      </div>

      {distance !== null && (
        <div className="glass-panel distance-display">
          <Compass size={40} className="pulse" color="var(--accent-blue)" />
          <div className="distance-value">{distance} <span className="distance-unit">km</span></div>
          <p className="subtitle">Distance to {targetUsername}</p>
        </div>
      )}

      {/* Map visualization */}
      <LiveMap 
        myLocation={myLocation} 
        targetLocation={targetLocation}
        myUsername={username}
        targetUsername={targetUsername}
      />
      
    </div>
  );
}

export default App;
