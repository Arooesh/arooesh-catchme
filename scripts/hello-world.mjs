import { io } from 'socket.io-client';

const baseUrl = process.env.CATCHME_URL || 'http://localhost:3000';
const jar = new Map();

function storeCookies(response) {
  const raw = response.headers.getSetCookie?.() ?? [];
  for (const entry of raw) {
    const [pair] = entry.split(';');
    const [name, value] = pair.split('=');
    jar.set(name, value);
  }
}

function cookieHeader() {
  return [...jar.entries()].map(([k, v]) => `${k}=${v}`).join('; ');
}

async function fetchWithSession(path, init = {}) {
  const headers = new Headers(init.headers);
  if (jar.size > 0) {
    headers.set('cookie', cookieHeader());
  }
  const response = await fetch(`${baseUrl}${path}`, { ...init, headers });
  storeCookies(response);
  return response;
}

const meRes = await fetchWithSession('/api/me');
const me = await meRes.json();
console.log('Session:', me);

const socket = io(baseUrl, {
  extraHeaders: { cookie: cookieHeader() },
  transports: ['websocket'],
});

const moved = new Promise((resolve, reject) => {
  const timeout = setTimeout(() => reject(new Error('Timed out waiting for GPS echo')), 5000);

  socket.on('connect', () => {
    console.log('Socket connected');
    socket.emit('gps:update', { lat: 51.5074, lng: -0.1278 });
  });

  socket.on('player:moved', (player) => {
    if (player.id === me.playerId && player.lat === 51.5074) {
      clearTimeout(timeout);
      resolve(player);
    }
  });

  socket.on('connect_error', (error) => {
    clearTimeout(timeout);
    reject(error);
  });
});

const player = await moved;
console.log('GPS update received:', player);
socket.close();
console.log('Hello world complete — realtime GPS pipeline works.');
