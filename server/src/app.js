import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import multer from 'multer';
import publicRoutes from './routes/public.js';
import authRoutes from './routes/auth.js';
import orderRoutes from './routes/orders.js';
import adminRoutes from './routes/admin.js';

const app = express();
app.set('trust proxy', 1); // Render sits behind one proxy
app.set('query parser', 'simple');

// the last two are what the Android and iOS app send
const origins = [...(process.env.CLIENT_URL || '').split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean), 'https://localhost', 'capacitor://localhost'];
app.use(helmet());
app.use(cors({ origin: origins }));
app.use(compression());
app.use(express.json({ limit: '1mb' }));

app.get('/', (req, res) => res.send('Crave API is running'));
app.use('/api', publicRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);
app.use((req, res) => res.status(404).json({ error: 'Not found' }));

app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
  if (err.code === 11000) return res.status(409).json({ error: 'This phone number or email already has an account' });
  if (err.name === 'ValidationError') return res.status(400).json({ error: Object.values(err.errors)[0]?.message || 'Please check the form' });
  if (err instanceof multer.MulterError) return res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'Image must be under 8 MB' : 'Upload failed' });
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong. Please try again.' : err.message });
});
export default app;
