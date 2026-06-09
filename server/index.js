import express from 'express';
import session from 'express-session';
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || 'dev-session-secret';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: true, credentials: true },
});

const players = new Map();

const sessionMiddleware = session({
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false, httpOnly: true, maxAge: 24 * 60 * 60 * 1000 },
});

app.use(sessionMiddleware);

app.use(express.static(path.join(__dirname, '../public')));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, players: players.size });
});

app.get('/api/me', (req, res) => {
  if (!req.session.playerId) {
    req.session.playerId = `player-${randomUUID().slice(0, 8)}`;
    req.session.playerName = `Player ${players.size + 1}`;
  }
  res.json({
    playerId: req.session.playerId,
    playerName: req.session.playerName,
  });
});

app.use('/api', (req, res) => {
  if (!req.session.playerId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  res.status(404).json({ error: 'Not found' });
});

const wrapSession = (middleware) => (socket, next) =>
  middleware(socket.request, {}, next);

io.use(wrapSession(sessionMiddleware));
io.use((socket, next) => {
  const req = socket.request;
  if (!req.session?.playerId) {
    return next(new Error('Unauthorized'));
  }
  socket.data.playerId = req.session.playerId;
  socket.data.playerName = req.session.playerName;
  next();
});

io.on('connection', (socket) => {
  const { playerId, playerName } = socket.data;

  players.set(playerId, {
    id: playerId,
    name: playerName,
    lat: null,
    lng: null,
    updatedAt: Date.now(),
  });

  socket.emit('game:state', {
    you: playerId,
    players: [...players.values()],
  });
  socket.broadcast.emit('player:joined', players.get(playerId));

  socket.on('gps:update', ({ lat, lng }) => {
    const player = players.get(playerId);
    if (!player) return;

    player.lat = lat;
    player.lng = lng;
    player.updatedAt = Date.now();

    const payload = { ...player };
    socket.broadcast.emit('player:moved', payload);
    socket.emit('player:moved', payload);
  });

  socket.on('disconnect', () => {
    const removed = players.get(playerId);
    players.delete(playerId);
    if (removed) {
      io.emit('player:left', { id: playerId, name: playerName });
    }
  });
});

httpServer.listen(PORT, () => {
  console.log(`CatchMe dev server listening on http://localhost:${PORT}`);
});
