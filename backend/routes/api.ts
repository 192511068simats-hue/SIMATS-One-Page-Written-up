import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { generateDescription } from '../controllers/descriptionController';
import { generatePDF, generateDOCX, getProgress } from '../controllers/documentController';

const router = Router();

// Ensure uploads folder exists
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  try {
    fs.mkdirSync(uploadsDir, { recursive: true });
  } catch (err) {
    console.error(`[${new Date().toISOString()}] Failed to create uploads directory:`, err);
  }
}

// Multer configuration for image uploads
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (_req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only JPEG and PNG images are allowed'));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB per file
});

// GET /api/progress/:jobId
router.get('/progress/:jobId', getProgress);

// POST /api/generate-description
router.post('/generate-description', express_json_only, generateDescription);

// POST /api/generate-pdf
router.post('/generate-pdf', upload.array('images', 3), generatePDF);

// POST /api/generate-docx
router.post('/generate-docx', upload.array('images', 3), generateDOCX);

// Middleware to ensure JSON content type for description endpoint
function express_json_only(req: any, res: any, next: any) {
  if (req.is('application/json')) {
    next();
  } else {
    res.status(400).json({ error: 'Content-Type must be application/json' });
  }
}

export default router;
