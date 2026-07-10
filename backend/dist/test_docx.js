"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const docxService_1 = require("./services/docxService");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
async function test() {
    const dummyImage = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'); // 1x1 png
    const data = {
        studentName: 'Test Student',
        registerNumber: '12345678',
        courseCode: 'SEC101',
        slot: 'A1',
        courseName: 'Engineering Design',
        facultyName: 'Dr. Supervisor',
        projectTitle: 'Smart Generator Capstone Project',
        moduleNumber: 'Module-1',
        descriptions: {
            projectDescription: 'This is a test project description for the capstone report generator.',
            moduleTitle: 'Test Module Title',
            moduleName: 'Test Module Title',
            moduleDescription: 'This is a test module description text explaining the details of the module operation.',
            studentContribution: 'The student contributed to wiring, testing, and debugging the embedded control software.',
        },
        images: [dummyImage, dummyImage, dummyImage],
        textEmphasis: 'normal',
    };
    try {
        console.log('Generating DOCX...');
        const docxBuffer = await (0, docxService_1.generateDOCXDocument)(data);
        fs_1.default.writeFileSync(path_1.default.join(__dirname, 'test_output.docx'), docxBuffer);
        console.log('Success! DOCX saved to test_output.docx');
    }
    catch (err) {
        console.error('Error generating DOCX:', err);
    }
}
test();
//# sourceMappingURL=test_docx.js.map