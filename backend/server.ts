import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import apiRoutes from './routes/api';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type'],
}));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Serve logos statically
app.use('/logos', express.static(path.join(__dirname, '..', 'public', 'logos')));

// Request logger middleware
app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// API Routes
app.use('/api', apiRoutes);

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Serve frontend static files from dist
const frontendDist = path.join(__dirname, '..', 'frontend', 'dist');
const frontendDistProd = path.join(__dirname, '..', '..', 'frontend', 'dist');
const distPath = fs.existsSync(frontendDist) ? frontendDist : frontendDistProd;

if (fs.existsSync(distPath)) {
  console.log(`Serving static frontend files from: ${distPath}`);
  app.use(express.static(distPath));
  // Catch-all route to serve the React application
  app.get('*any', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
} else {
  console.warn(`⚠️ Frontend build not found at: ${distPath}. Run 'npm run build' in frontend directory.`);
}

app.listen(PORT, () => {
  console.log(`🚀 SIMATS Backend running on http://localhost:${PORT}`);
});

export default app;
