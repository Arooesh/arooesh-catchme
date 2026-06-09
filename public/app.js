const statusEl = document.getElementById('status');
const playerNameEl = document.getElementById('player-name');
const latEl = document.getElementById('lat');
const lngEl = document.getElementById('lng');
const playersEl = document.getElementById('players');

const livePlayers = new Map();

function renderPlayers() {
  playersEl.innerHTML = '';
  for (const player of livePlayers.values()) {
    const item = document.createElement('li');
    const coords =
      player.lat != null && player.lng != null
        ? `${player.lat.toFixed(5)}, ${player.lng.toFixed(5)}`
        : 'waiting for GPS…';
    item.textContent = `${player.name} (${player.id}) — ${coords}`;
    playersEl.appendChild(item);
  }
}

function upsertPlayer(player) {
  livePlayers.set(player.id, { ...livePlayers.get(player.id), ...player });
  renderPlayers();
}

function removePlayer({ id }) {
  livePlayers.delete(id);
  renderPlayers();
}

async function bootstrap() {
  const meRes = await fetch('/api/me', { credentials: 'include' });
  const me = await meRes.json();
  playerNameEl.textContent = `${me.playerName} (${me.playerId})`;

  const socket = io({ withCredentials: true });

  socket.on('connect', () => {
    statusEl.textContent = 'Connected — sharing live GPS updates';
  });

  socket.on('disconnect', () => {
    statusEl.textContent = 'Disconnected';
  });

  socket.on('game:state', ({ players }) => {
    livePlayers.clear();
    for (const player of players) {
      livePlayers.set(player.id, player);
    }
    renderPlayers();
  });

  socket.on('player:joined', upsertPlayer);
  socket.on('player:moved', upsertPlayer);
  socket.on('player:left', removePlayer);

  if (!navigator.geolocation) {
    statusEl.textContent = 'Geolocation is not supported in this browser';
    return;
  }

  navigator.geolocation.watchPosition(
    (position) => {
      const { latitude: lat, longitude: lng } = position.coords;
      latEl.textContent = lat.toFixed(5);
      lngEl.textContent = lng.toFixed(5);
      socket.emit('gps:update', { lat, lng });
    },
    (error) => {
      statusEl.textContent = `GPS error: ${error.message}`;
    },
    { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 },
  );
}

bootstrap().catch((error) => {
  statusEl.textContent = `Failed to start: ${error.message}`;
});
