# Live GPS Location Share

A full-stack web application that allows users to share their live GPS locations and calculate the real-time distance between them in kilometers.

## Features

- Real-Time Global Distance sharing via WebSockets
- Premium Glassmorphism & Modern aesthetic UI
- Real-time Interactive Leaflet Maps
- Uses Haversine Formula for sub-km level precision

## Directory Structure
- `backend/` - Node.js + Express + Socket.IO real-time event server
- `frontend/` - Vite + React application with custom Vanilla CSS styles

## How to Run Locally

You need Node.js installed on your system.

### 1. Run Backend

```bash
cd backend
npm install
npm start
```
The backend server runs on `http://localhost:5000`.

### 2. Run Frontend

```bash
cd frontend
npm install
npm run dev
```
Open the Vite URL (usually `http://localhost:5173`) in your browser. 

> **Important**: Geolocation permissions require a Secure Context. `localhost` is natively considered secure, so you can test it locally.

There is no persistent data. The backend manages transient memory of connected users via their socket states. Note that starting multiple browser sessions will work perfectly as distinct users to simulate mapping.

## Deployment Instructions

### Deploying the Backend (Render or Railway)
1. Commit the code to GitHub.
2. In Render, create a new "Web Service" and link your repo.
3. Set the Root Directory to `backend`.
4. Build command: `npm install`
5. Start command: `npm start`
6. Auto-deployment will handle the Node process.

### Deploying the Frontend (Vercel)
1. Keep the code in the same Git repo.
2. Go to Vercel and Import Project.
3. Set the Root Directory to `frontend`.
4. Vercel will auto-detect Vite. Build command is `npm run build` and output directory is `dist`.
5. Under Environment Variables, add `VITE_BACKEND_URL` pointing to your Render backend URL (e.g., `https://my-backend.onrender.com`).
6. Deploy! HTTPS is automatically handled.
