import 'dotenv/config';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import http from 'http';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import { router } from './routes.js';
import { Order } from './models.js';

const __filename = fileURLToPath(import.meta.url);

const __dirname = path.dirname(__filename);
if (!process.env.MONGODB_URI) {
  dotenv.config({ path: path.resolve(__dirname, '../../.env') });
}

const origin = process.env.CLIENT_URL;
const app = express();
app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://10.218.36.139:5173',
    'https://kartheekgoud.github.io'
  ]
}));
// rawBody is needed to verify Razorpay webhook signatures
app.use(express.json({ limit: '100kb', verify: (req, res, buf) => { req.rawBody = buf; } }));
app.use('/api', rateLimit({ windowMs: 60_000, limit: 300 }));
app.use('/api/auth', rateLimit({ windowMs: 15 * 60_000, limit: 30 }));
const server = http.createServer(app);
const io = new Server(server, {
 cors: {
  origin: [
    'http://localhost:5173',
    'http://10.218.36.139:5173',
    'https://kartheekgoud.github.io'
  ]
}
});
app.set('io', io);
app.get('/health', (_, res) => res.json({ ok: true }));
app.use('/api', router);
app.use((err, req, res, next) => { console.error(err); res.status(500).json({ error: err.message }); });

io.use((s, next) => { try { s.user = jwt.verify(s.handshake.auth.token, process.env.JWT_SECRET); next(); } catch { next(new Error('auth')); } });
io.on('connection', s => {
  s.join('u:' + s.user.id);
  s.on('join', async id => {
    const o = await Order.findById(id).catch(() => null);
    if (o && [o.customer, o.partner, o.restaurantOwner].some(x => String(x) === s.user.id)) s.join('order:' + id);
  });
  // Delivery partner GPS -> persisted -> broadcast to the order room
  s.on('loc', async ({ orderId, lat, lng }) => {
    if (s.user.role !== 'partner' || typeof lat !== 'number' || typeof lng !== 'number') return;
    const o = await Order.findOneAndUpdate({ _id: orderId, partner: s.user.id, status: { $ne: 'delivered' } }, { partnerLocation: { lat, lng, at: new Date() } });
    if (o) io.to('order:' + orderId).emit('loc', { lat, lng });
  });
});

async function startServer() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI is missing in .env');
    }
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB connected');
server.listen(process.env.PORT || 5000, '0.0.0.0', () => console.log('QuickBite API running'));
  } catch (err) {
    console.error('Startup failed:', err.message);
    process.exit(1);
  }
}


startServer();
