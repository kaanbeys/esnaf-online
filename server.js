const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const crypto = require('crypto');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.json());
app.use(express.static('public'));

const users = new Map();
const rooms = new Map();
const roomNames = ['istanbul-1', 'luleburgaz-1'];
for (const name of roomNames) rooms.set(name, { listings: [], players: new Map() });

function hash(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}
app.post('/api/register', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password || username.length < 3 || password.length < 4)
    return res.status(400).json({ error: 'Kullanıcı adı en az 3, şifre en az 4 karakter olmalı.' });
  if (users.has(username.toLowerCase())) return res.status(409).json({ error: 'Bu kullanıcı adı alınmış.' });
  const salt = crypto.randomBytes(16).toString('hex');
  users.set(username.toLowerCase(), { username, salt, passwordHash: hash(password, salt), cash: 50000, stock: {} });
  res.json({ username, cash: 50000 });
});
app.post('/api/login', (req, res) => {
  const { username, password } = req.body || {};
  const user = users.get(String(username || '').toLowerCase());
  if (!user || hash(String(password || ''), user.salt) !== user.passwordHash)
    return res.status(401).json({ error: 'Kullanıcı adı veya şifre hatalı.' });
  res.json({ username: user.username, cash: user.cash, stock: user.stock });
});

io.on('connection', socket => {
  let currentUser = null, currentRoom = null;
  socket.on('join', ({ username, room }) => {
    const user = users.get(String(username || '').toLowerCase());
    if (!user || !rooms.has(room)) return socket.emit('notice', 'Önce giriş yap ve geçerli bir sunucu seç.');
    if (currentRoom) socket.leave(currentRoom);
    currentUser = user; currentRoom = room; socket.join(room);
    rooms.get(room).players.set(socket.id, user.username);
    io.to(room).emit('players', [...rooms.get(room).players.values()]);
    socket.emit('market', rooms.get(room).listings);
  });
  socket.on('chat', message => {
    if (!currentUser || !currentRoom) return;
    const clean = String(message || '').trim().slice(0, 250);
    if (clean) io.to(currentRoom).emit('chat', { username: currentUser.username, message: clean });
  });
  socket.on('list-item', ({ product, price, quantity }) => {
    if (!currentUser || !currentRoom) return;
    const p = Number(price), q = Number(quantity);
    if (!product || !Number.isFinite(p) || p < 1 || !Number.isInteger(q) || q < 1) return;
    const listing = { id: crypto.randomUUID(), seller: currentUser.username, product: String(product).slice(0,40), price: p, quantity: q };
    rooms.get(currentRoom).listings.push(listing);
    io.to(currentRoom).emit('market', rooms.get(currentRoom).listings);
  });
  socket.on('disconnect', () => {
    if (currentRoom && rooms.has(currentRoom)) {
      rooms.get(currentRoom).players.delete(socket.id);
      io.to(currentRoom).emit('players', [...rooms.get(currentRoom).players.values()]);
    }
  });
});
const port = process.env.PORT || 3000;
server.listen(port, () => console.log(`ESNAF ONLINE running on ${port}`));
