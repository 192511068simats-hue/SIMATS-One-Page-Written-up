"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const descriptionController_1 = require("../controllers/descriptionController");
const documentController_1 = require("../controllers/documentController");
const router = (0, express_1.Router)();
// Ensure uploads folder exists
const uploadsDir = path_1.default.join(__dirname, '..', 'uploads');
if (!fs_1.default.existsSync(uploadsDir)) {
    try {
        fs_1.default.mkdirSync(uploadsDir, { recursive: true });
    }
    catch (err) {
        console.error(`[${new Date().toISOString()}] Failed to create uploads directory:`, err);
    }
}
// Multer configuration for image uploads
const storage = multer_1.default.diskStorage({
    destination: (_req, _file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (_req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path_1.default.extname(file.originalname));
    }
});
const fileFilter = (_req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg'];
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    }
    else {
        cb(new Error('Only JPEG and PNG images are allowed'));
    }
};
const upload = (0, multer_1.default)({
    storage,
    fileFilter,
    limits: { fileSize: 10 * 1024 * 1024 } // 10MB per file
});
// GET /api/progress/:jobId
router.get('/progress/:jobId', documentController_1.getProgress);
// POST /api/generate-description
router.post('/generate-description', express_json_only, descriptionController_1.generateDescription);
// POST /api/generate-pdf
router.post('/generate-pdf', upload.array('images', 3), documentController_1.generatePDF);
// POST /api/generate-docx
router.post('/generate-docx', upload.array('images', 3), documentController_1.generateDOCX);
// Middleware to ensure JSON content type for description endpoint
function express_json_only(req, res, next) {
    if (req.is('application/json')) {
        next();
    }
    else {
        res.status(400).json({ error: 'Content-Type must be application/json' });
    }
}
exports.default = router;
//# sourceMappingURL=api.js.map