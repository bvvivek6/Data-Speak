import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

import schemaRoutes from './routes/schema.routes';
import queryRoutes from './routes/query.routes';
import speechRoutes from './routes/speech.routes';
import authRoutes from './routes/auth.routes';
import { ensureAuthTables } from './db/authSchema';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/auth', authRoutes);
app.use('/api/schema', schemaRoutes);
app.use('/api/query', queryRoutes);
app.use('/api/speech', speechRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Voice-to-SQL Analytics API is running' });
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  ensureAuthTables().catch((err) => {
    console.warn('Auth schema initialization deferred (PostgreSQL may not be up yet):', err.message);
  });
});
