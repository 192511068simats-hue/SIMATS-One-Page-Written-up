"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const dotenv_1 = __importDefault(require("dotenv"));
const api_1 = __importDefault(require("./routes/api"));
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 3001;
// Middleware
app.use((0, cors_1.default)({
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type'],
}));
app.use(express_1.default.json({ limit: '50mb' }));
app.use(express_1.default.urlencoded({ extended: true, limit: '50mb' }));
// Serve logos statically
app.use('/logos', express_1.default.static(path_1.default.join(__dirname, '..', 'public', 'logos')));
// Request logger middleware
app.use((req, _res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});
// API Routes
app.use('/api', api_1.default);
// Health check
app.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});
// Serve frontend static files from dist
const frontendDist = path_1.default.join(__dirname, '..', 'frontend', 'dist');
const frontendDistProd = path_1.default.join(__dirname, '..', '..', 'frontend', 'dist');
const distPath = fs_1.default.existsSync(frontendDist) ? frontendDist : frontendDistProd;
if (fs_1.default.existsSync(distPath)) {
    console.log(`Serving static frontend files from: ${distPath}`);
    app.use(express_1.default.static(distPath));
    // Catch-all route to serve the React application
    app.get('*any', (_req, res) => {
        res.sendFile(path_1.default.join(distPath, 'index.html'));
    });
}
else {
    console.warn(`⚠️ Frontend build not found at: ${distPath}. Run 'npm run build' in frontend directory.`);
}
app.listen(PORT, () => {
    console.log(`🚀 SIMATS Backend running on http://localhost:${PORT}`);
});
exports.default = app;
//# sourceMappingURL=server.js.map