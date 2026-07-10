"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateDescription = generateDescription;
const geminiService_1 = require("../services/geminiService");
async function generateDescription(req, res) {
    try {
        const { projectTitle, modules, moduleNames, moduleNumber, contentLengthConfig } = req.body;
        if (!projectTitle) {
            res.status(400).json({ error: 'Project title is required' });
            return;
        }
        // Parse module names from either modules (array) or moduleNames (legacy string/array)
        let parsedModules = [];
        if (Array.isArray(modules)) {
            parsedModules = modules.map((m) => String(m).trim()).filter((m) => m.length > 0);
        }
        else if (moduleNames) {
            if (typeof moduleNames === 'string') {
                parsedModules = moduleNames.split('\n').map((m) => m.trim()).filter((m) => m.length > 0);
            }
            else if (Array.isArray(moduleNames)) {
                parsedModules = moduleNames.map((m) => String(m).trim()).filter((m) => m.length > 0);
            }
        }
        const description = await (0, geminiService_1.generateAIDescription)(projectTitle, parsedModules, moduleNumber, contentLengthConfig);
        // Return the flat JSON structure directly as requested
        res.json({
            projectDescription: description.projectDescription,
            moduleTitle: description.moduleTitle,
            moduleDescription: description.moduleDescription,
            studentContribution: description.studentContribution
        });
    }
    catch (error) {
        console.error('Description generation error:', error);
        res.status(500).json({ error: 'Failed to generate description' });
    }
}
//# sourceMappingURL=descriptionController.js.map