import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import passport from 'passport';
import cors from 'cors';
import authRoutes from './routes/auth.routes.js';
import googleAuthRoutes from './routes/googleAuth.routes.js';
import userRoutes from './routes/user.routes.js';
import folderRoutes from './routes/folder.routes.js';
import fileRoutes from './routes/file.routes.js';
import shareRoutes from './routes/share.routes.js';
import './config/passport.js'; // passport google strategy

const app = express();
app.use(express.json());

// CORS: allowed origins from env
const allowed = process.env.CORS_ALLOWED_ORIGINS?.split(',') || [];
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowed.includes(origin)) callback(null, true);
    else callback(new Error('Not allowed'));
  },
  credentials: true
}));

app.use(passport.initialize());

app.use('/api/auth', authRoutes);
app.use('/api/auth', googleAuthRoutes);
app.use('/api/users', userRoutes);
app.use('/api/folders', folderRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/shares', shareRoutes);

app.get('/', (_req, res) => res.json({ status: 'ok', time: new Date() }));

app.use((_, res) => res.status(404).json({ error: 'No endpoint' }));

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => console.log(`Server listening on ${PORT}`));
