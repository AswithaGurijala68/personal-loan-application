import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.js';
import applicationRoutes from './routes/application.js';
import adminRoutes from './routes/admin.js';
import { pool, initDb } from './db/index.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', service: 'EZFINANZ backend', db: 'mysql' });
  } catch (e) {
    res.status(503).json({ status: 'error', service: 'EZFINANZ backend', db: 'unreachable' });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/application', applicationRoutes);
app.use('/api/admin', adminRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

const PORT = process.env.PORT || 4000;

async function start() {
  try {
    await initDb();
    console.log('Connected to MySQL and verified schema.');
  } catch (e) {
    console.error('Failed to connect to MySQL. Check DATABASE_URL / MYSQL_* env vars in backend/.env.');
    console.error(e.message);
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`EZFINANZ backend running on http://localhost:${PORT}`);
  });
}

start();
