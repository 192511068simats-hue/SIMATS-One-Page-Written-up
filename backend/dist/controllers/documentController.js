"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.jobProgress = void 0;
exports.getProgress = getProgress;
exports.generatePDF = generatePDF;
exports.generateDOCX = generateDOCX;
const pdfService_1 = require("../services/pdfService");
const docxService_1 = require("../services/docxService");
const geminiService_1 = require("../services/geminiService");
const fs_1 = __importDefault(require("fs"));
// In-memory progress registry
exports.jobProgress = {};
/**
 * Endpoint to retrieve progress of a specific job
 */
async function getProgress(req, res) {
    const { jobId } = req.params;
    if (!jobId) {
        res.status(400).json({ error: 'Job ID is required' });
        return;
    }
    const status = exports.jobProgress[jobId] || { progress: 0, step: 'Initializing...' };
    res.json(status);
}
async function generatePDF(req, res) {
    const formData = req.body;
    const files = req.files;
    const jobId = formData.jobId;
    const updateProgress = (progress, step) => {
        if (jobId) {
            exports.jobProgress[jobId] = { progress, step };
            console.log(`[${new Date().toISOString()}] Job ${jobId}: [${progress}%] ${step}`);
        }
    };
    try {
        updateProgress(10, 'Preparing Report...');
        // Validate
        const validation = validateFormData(formData, files);
        if (!validation.valid) {
            updateProgress(0, `Validation Failed: ${validation.error}`);
            res.status(400).json({ error: validation.error });
            return;
        }
        // Determine descriptions (either pre-generated from client preview or generated fresh)
        let descriptions;
        if (formData.projectDescription && formData.moduleDescription && formData.studentContribution) {
            updateProgress(30, 'Preparing AI Content...');
            descriptions = {
                projectDescription: formData.projectDescription,
                moduleTitle: formData.moduleTitle || formData.moduleName || 'Core Module',
                moduleName: formData.moduleTitle || formData.moduleName || 'Core Module', // Compatibility alias
                moduleDescription: formData.moduleDescription,
                studentContribution: formData.studentContribution,
            };
        }
        else {
            updateProgress(30, 'Generating AI Content...');
            const moduleNames = formData.moduleNames
                ? formData.moduleNames.split('\n').map(m => m.trim()).filter(m => m.length > 0)
                : undefined;
            descriptions = await (0, geminiService_1.generateAIDescription)(formData.projectTitle, moduleNames, formData.moduleNumber);
        }
        updateProgress(60, 'Creating PDF...');
        const imageBuffers = files.map(f => fs_1.default.readFileSync(f.path));
        const pdfBytes = await (0, pdfService_1.generatePDFDocument)({
            ...formData,
            descriptions,
            images: imageBuffers,
        });
        updateProgress(90, 'Almost Done...');
        files.forEach(f => {
            try {
                fs_1.default.unlinkSync(f.path);
            }
            catch (e) { /* ignore */ }
        });
        updateProgress(100, 'Completed');
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'attachment; filename="SIMATS_Capstone_Report.pdf"');
        res.send(Buffer.from(pdfBytes));
    }
    catch (error) {
        const errorStack = error.stack || error;
        console.error(`[${new Date().toISOString()}] PDF generation error:`, errorStack);
        updateProgress(0, `Generation Failed: ${error.message || error}`);
        res.status(500).json({ error: 'Failed to generate PDF', details: error.message || error });
    }
    finally {
        if (jobId) {
            // Retain progress in registry for 10 seconds so the client can pull the final state
            setTimeout(() => {
                delete exports.jobProgress[jobId];
            }, 10000);
        }
    }
}
async function generateDOCX(req, res) {
    const formData = req.body;
    const files = req.files;
    const jobId = formData.jobId;
    const updateProgress = (progress, step) => {
        if (jobId) {
            exports.jobProgress[jobId] = { progress, step };
            console.log(`[${new Date().toISOString()}] Job ${jobId}: [${progress}%] ${step}`);
        }
    };
    try {
        updateProgress(10, 'Preparing Report...');
        // Validate
        const validation = validateFormData(formData, files);
        if (!validation.valid) {
            updateProgress(0, `Validation Failed: ${validation.error}`);
            res.status(400).json({ error: validation.error });
            return;
        }
        // Determine descriptions (either pre-generated from client preview or generated fresh)
        let descriptions;
        if (formData.projectDescription && formData.moduleDescription && formData.studentContribution) {
            updateProgress(30, 'Preparing AI Content...');
            descriptions = {
                projectDescription: formData.projectDescription,
                moduleTitle: formData.moduleTitle || formData.moduleName || 'Core Module',
                moduleName: formData.moduleTitle || formData.moduleName || 'Core Module', // Compatibility alias
                moduleDescription: formData.moduleDescription,
                studentContribution: formData.studentContribution,
            };
        }
        else {
            updateProgress(30, 'Generating AI Content...');
            const moduleNames = formData.moduleNames
                ? formData.moduleNames.split('\n').map(m => m.trim()).filter(m => m.length > 0)
                : undefined;
            descriptions = await (0, geminiService_1.generateAIDescription)(formData.projectTitle, moduleNames, formData.moduleNumber);
        }
        updateProgress(60, 'Creating DOCX...');
        const imageBuffers = files.map(f => fs_1.default.readFileSync(f.path));
        const docxBuffer = await (0, docxService_1.generateDOCXDocument)({
            ...formData,
            descriptions,
            images: imageBuffers,
        });
        updateProgress(90, 'Almost Done...');
        files.forEach(f => {
            try {
                fs_1.default.unlinkSync(f.path);
            }
            catch (e) { /* ignore */ }
        });
        updateProgress(100, 'Completed');
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        res.setHeader('Content-Disposition', 'attachment; filename="SIMATS_Capstone_Report.docx"');
        res.send(Buffer.from(docxBuffer));
    }
    catch (error) {
        const errorStack = error.stack || error;
        console.error(`[${new Date().toISOString()}] DOCX generation error:`, errorStack);
        updateProgress(0, `Generation Failed: ${error.message || error}`);
        res.status(500).json({ error: 'Failed to generate DOCX', details: error.message || error });
    }
    finally {
        if (jobId) {
            // Retain progress in registry for 10 seconds so the client can pull the final state
            setTimeout(() => {
                delete exports.jobProgress[jobId];
            }, 10000);
        }
    }
}
function validateFormData(data, files) {
    if (!data)
        return { valid: false, error: 'No form data received' };
    if (!data.studentName?.trim())
        return { valid: false, error: 'Student Name is required' };
    if (!data.registerNumber?.trim())
        return { valid: false, error: 'Register Number is required' };
    if (!data.courseCode?.trim())
        return { valid: false, error: 'Course Code is required' };
    if (!data.slot?.trim())
        return { valid: false, error: 'Slot is required' };
    if (!data.courseName?.trim())
        return { valid: false, error: 'Course Name is required' };
    if (!data.facultyName?.trim())
        return { valid: false, error: 'Faculty Name is required' };
    if (!data.projectTitle?.trim())
        return { valid: false, error: 'Project Title is required' };
    if (!files || files.length !== 3)
        return { valid: false, error: 'Exactly 3 images are required' };
    return { valid: true };
}
//# sourceMappingURL=documentController.js.map