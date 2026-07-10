"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateDOCXDocument = generateDOCXDocument;
const docx_1 = require("docx");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const pdfService_1 = require("./pdfService");
const sharp_1 = __importDefault(require("sharp"));
async function generateDOCXDocument(data) {
    // Load logos
    const logosDir = path_1.default.join(__dirname, '..', '..', 'public', 'logos');
    let leftLogoBuffer = null;
    let leftLogoType = 'png';
    let rightLogoBuffer = null;
    let rightLogoType = 'png';
    try {
        const leftLogoPath = path_1.default.join(logosDir, 'saveetha-logo.png');
        const rightLogoPath = path_1.default.join(logosDir, 'simats-logo.png');
        if (fs_1.default.existsSync(leftLogoPath)) {
            leftLogoBuffer = fs_1.default.readFileSync(leftLogoPath);
            try {
                const metadata = await (0, sharp_1.default)(leftLogoBuffer).metadata();
                leftLogoType = metadata.format === 'png' ? 'png' : metadata.format === 'gif' ? 'gif' : 'jpg';
            }
            catch (err) {
                console.warn('Could not read left logo metadata:', err);
            }
        }
        if (fs_1.default.existsSync(rightLogoPath)) {
            rightLogoBuffer = fs_1.default.readFileSync(rightLogoPath);
            try {
                const metadata = await (0, sharp_1.default)(rightLogoBuffer).metadata();
                rightLogoType = metadata.format === 'png' ? 'png' : metadata.format === 'gif' ? 'gif' : 'jpg';
            }
            catch (err) {
                console.warn('Could not read right logo metadata:', err);
            }
        }
    }
    catch (e) {
        console.warn('Could not load logos:', e);
    }
    // Process uploaded images to get dimensions
    const processedImages = [];
    for (const imgBuffer of data.images) {
        try {
            const metadata = await (0, sharp_1.default)(imgBuffer).metadata();
            processedImages.push({
                buffer: imgBuffer,
                width: metadata.width || 400,
                height: metadata.height || 300,
            });
        }
        catch {
            processedImages.push({
                buffer: imgBuffer,
                width: 400,
                height: 300,
            });
        }
    }
    // === SOLVE DESCRIPTIONS LAYOUT (Exact Times New Roman metrics) ===
    const { firstSentence, remainingText } = splitModuleDescription(data.descriptions.moduleDescription);
    const moduleTitleString = data.descriptions.moduleTitle || data.descriptions.moduleName || 'Core Module';
    // Define fallbacks for descriptions (matching ReportPreview)
    const projDescText = data.descriptions.projectDescription || 'Provide project details. Gemini AI or manual input will populate this section with descriptive system workflows.';
    const modIntroText = firstSentence || 'The first introductory sentence of the module operability will be extracted and displayed here.';
    const modDetailText = remainingText || 'The remaining functional descriptions of the module, core processes, sensor operations, and calibrations will render in this block.';
    const studContribText = data.descriptions.studentContribution || 'Details outlining specific student contributions, wiring layouts, firmware compilation, testing setups will be detailed here.';
    // Run solver with standard width (487.28 pt) and height (387.89 pt)
    // Matching maximum height allocated in A4 page layout
    const fit = (0, pdfService_1.solveLayout)(projDescText, modIntroText, modDetailText, studContribText, 487.28, 387.89);
    const lineSpacingTwips = Math.round(fit.lineSpacing * 20);
    const afterSpacingTwips = Math.round(fit.gapHeight * 20);
    const titleSpacingTwips = Math.round(fit.titleSpacing * 20);
    const fontSizeHalfPts = Math.round(fit.fontSize * 2);
    // === DEFINE PAGE DIMENSIONS AND MARGINS (A4, matching PDF exact margins) ===
    const PAGE_WIDTH_TWIPS = 11906; // 210mm in twips
    const TOP_MARGIN_TWIPS = 720; // 36pt matching TOP_MARGIN in PDF
    const BOTTOM_MARGIN_TWIPS = 600; // 30pt matching BOTTOM_MARGIN in PDF
    const SIDE_MARGIN_TWIPS = 840; // 42pt matching MARGIN in PDF
    const PRINTABLE_WIDTH_TWIPS = PAGE_WIDTH_TWIPS - 2 * SIDE_MARGIN_TWIPS; // 10226 twips (511.3 pt)
    // Define 6 column widths spanning exactly 10226 twips: [1704, 1704, 1705, 1705, 1704, 1704]
    const colWidths = [1704, 1704, 1705, 1705, 1704, 1704];
    // === IMAGE SCALING & CELLS ===
    const photoSubtitle = `(3 photographs - Module Photo, Individual student contribution module work in the project and presentation image)`;
    const imgCells = processedImages.map((img, index) => {
        const maxW = 157; // matching PDF imgWidth exactly
        const maxH = 120; // matching PDF imgHeight exactly
        let scale = maxW / img.width;
        let targetWidth = maxW;
        let scaledHeight = img.height * scale;
        if (scaledHeight > maxH) {
            scale = maxH / img.height;
            scaledHeight = maxH;
            targetWidth = img.width * scale;
        }
        const cellWidth = index === 1 ? 3410 : 3408;
        return new docx_1.TableCell({
            children: [
                new docx_1.Paragraph({
                    alignment: docx_1.AlignmentType.CENTER,
                    keepLines: true,
                    keepNext: true,
                    spacing: { before: 0, after: 0, line: 2400, lineRule: docx_1.LineRuleType.EXACTLY }, // exactly 120pt height for image run
                    children: [
                        new docx_1.ImageRun({
                            data: img.buffer,
                            transformation: {
                                width: targetWidth,
                                height: scaledHeight,
                            },
                            type: 'png',
                        }),
                    ],
                }),
            ],
            columnSpan: 2,
            width: { size: cellWidth, type: docx_1.WidthType.DXA },
            verticalAlign: docx_1.VerticalAlign.CENTER,
            borders: {
                top: { style: docx_1.BorderStyle.NONE },
                bottom: { style: docx_1.BorderStyle.SINGLE, size: 6, color: '000000' },
                left: index === 0
                    ? { style: docx_1.BorderStyle.SINGLE, size: 6, color: '000000' }
                    : { style: docx_1.BorderStyle.NONE },
                right: index === 2
                    ? { style: docx_1.BorderStyle.SINGLE, size: 6, color: '000000' }
                    : { style: docx_1.BorderStyle.NONE },
            },
            margins: { left: 0, right: 0, top: 260, bottom: 260 }, // 13 pt top and bottom, total 26 pt = 520 twips
        });
    });
    // === DESCRIPTIONS PARAGRAPHS ===
    const descriptionParagraphs = [
        // Project Description block
        new docx_1.Paragraph({
            keepLines: true,
            keepNext: true,
            spacing: { before: 40, after: 0, line: lineSpacingTwips, lineRule: docx_1.LineRuleType.EXACTLY },
            children: [
                new docx_1.TextRun({
                    text: 'Project Description:',
                    size: fontSizeHalfPts,
                    font: 'Times New Roman',
                    ...getDocxStyle(true, data.textEmphasis),
                }),
            ],
        }),
        new docx_1.Paragraph({
            keepLines: true,
            keepNext: true,
            spacing: { before: 0, after: afterSpacingTwips, line: lineSpacingTwips, lineRule: docx_1.LineRuleType.EXACTLY },
            children: [
                new docx_1.TextRun({
                    text: projDescText,
                    size: fontSizeHalfPts,
                    font: 'Times New Roman',
                    ...getDocxStyle(false, data.textEmphasis),
                }),
            ],
        }),
        // Module Header + intro sentence
        new docx_1.Paragraph({
            keepLines: true,
            keepNext: true,
            spacing: { before: 40, after: 0, line: lineSpacingTwips, lineRule: docx_1.LineRuleType.EXACTLY },
            children: [
                new docx_1.TextRun({
                    text: `${data.moduleNumber || 'Module-1'}: ${moduleTitleString.toUpperCase()}`,
                    size: fontSizeHalfPts,
                    font: 'Times New Roman',
                    ...getDocxStyle(true, data.textEmphasis),
                }),
            ],
        }),
        new docx_1.Paragraph({
            keepLines: true,
            keepNext: true,
            spacing: { before: 0, after: afterSpacingTwips, line: lineSpacingTwips, lineRule: docx_1.LineRuleType.EXACTLY },
            children: [
                new docx_1.TextRun({
                    text: modIntroText,
                    size: fontSizeHalfPts,
                    font: 'Times New Roman',
                    ...getDocxStyle(false, data.textEmphasis),
                }),
            ],
        }),
        // Module Description detailed block
        new docx_1.Paragraph({
            keepLines: true,
            keepNext: true,
            spacing: { before: 40, after: 0, line: lineSpacingTwips, lineRule: docx_1.LineRuleType.EXACTLY },
            children: [
                new docx_1.TextRun({
                    text: 'Module Description:',
                    size: fontSizeHalfPts,
                    font: 'Times New Roman',
                    ...getDocxStyle(true, data.textEmphasis),
                }),
            ],
        }),
        new docx_1.Paragraph({
            keepLines: true,
            keepNext: true,
            spacing: { before: 0, after: afterSpacingTwips, line: lineSpacingTwips, lineRule: docx_1.LineRuleType.EXACTLY },
            children: [
                new docx_1.TextRun({
                    text: modDetailText,
                    size: fontSizeHalfPts,
                    font: 'Times New Roman',
                    ...getDocxStyle(false, data.textEmphasis),
                }),
            ],
        }),
        // Student Contribution
        new docx_1.Paragraph({
            keepLines: true,
            keepNext: true,
            spacing: { before: 40, after: 0, line: lineSpacingTwips, lineRule: docx_1.LineRuleType.EXACTLY },
            children: [
                new docx_1.TextRun({
                    text: 'Student Contribution:',
                    size: fontSizeHalfPts,
                    font: 'Times New Roman',
                    ...getDocxStyle(true, data.textEmphasis),
                }),
            ],
        }),
        new docx_1.Paragraph({
            keepLines: true,
            keepNext: true,
            spacing: { before: 0, after: 0, line: lineSpacingTwips, lineRule: docx_1.LineRuleType.EXACTLY },
            children: [
                new docx_1.TextRun({
                    text: studContribText,
                    size: fontSizeHalfPts,
                    font: 'Times New Roman',
                    ...getDocxStyle(false, data.textEmphasis),
                }),
            ],
        }),
    ];
    // Calculate signature spacing dynamically to fit EXACTLY one A4 page without recalculations
    // Target printable height is 15200 twips (leaving 318 twips safety margin buffer at the bottom of Page 1)
    // Constant rows total height: 6760 twips (Header, Details, Title, Photos, Signatures)
    // Remaining space for descriptions and signatures spacer: 15200 - 6760 = 8440 twips
    const solvedHeightTwips = Math.round(fit.totalHeight * 20);
    const sigSpacingTwips = Math.max(200, 8440 - solvedHeightTwips);
    // === INFO TABLE (Header & Student Details - No Borders) ===
    const infoTable = new docx_1.Table({
        layout: docx_1.TableLayoutType.FIXED,
        width: { size: PRINTABLE_WIDTH_TWIPS, type: docx_1.WidthType.DXA },
        columnWidths: colWidths,
        margins: { top: 0, bottom: 0, left: 0, right: 0 },
        borders: {
            top: { style: docx_1.BorderStyle.NONE },
            bottom: { style: docx_1.BorderStyle.NONE },
            left: { style: docx_1.BorderStyle.NONE },
            right: { style: docx_1.BorderStyle.NONE },
            insideHorizontal: { style: docx_1.BorderStyle.NONE },
            insideVertical: { style: docx_1.BorderStyle.NONE },
        },
        rows: [
            // 1. Header Row (58pt exact)
            new docx_1.TableRow({
                height: { value: 1160, rule: docx_1.HeightRule.EXACT },
                cantSplit: true,
                children: [
                    // Left logo
                    new docx_1.TableCell({
                        children: leftLogoBuffer
                            ? [
                                new docx_1.Paragraph({
                                    alignment: docx_1.AlignmentType.LEFT,
                                    keepLines: true,
                                    keepNext: true,
                                    children: [
                                        new docx_1.ImageRun({
                                            data: leftLogoBuffer,
                                            transformation: { width: 48, height: 48 },
                                            type: leftLogoType,
                                        }),
                                    ],
                                }),
                            ]
                            : [new docx_1.Paragraph('')],
                        width: { size: 1704, type: docx_1.WidthType.DXA },
                        verticalAlign: docx_1.VerticalAlign.CENTER,
                        borders: noBorders(),
                        margins: { left: 240, right: 0, top: 0, bottom: 0 },
                    }),
                    // Center title
                    new docx_1.TableCell({
                        children: [
                            new docx_1.Paragraph({
                                alignment: docx_1.AlignmentType.CENTER,
                                keepLines: true,
                                keepNext: true,
                                spacing: { before: 0, after: 15, line: 260, lineRule: docx_1.LineRuleType.EXACTLY },
                                children: [
                                    new docx_1.TextRun({ text: 'SIMATS ENGINEERING', bold: true, size: 26, font: 'Times New Roman' }),
                                ],
                            }),
                            new docx_1.Paragraph({
                                alignment: docx_1.AlignmentType.CENTER,
                                keepLines: true,
                                keepNext: true,
                                spacing: { before: 0, after: 15, line: 190, lineRule: docx_1.LineRuleType.EXACTLY },
                                children: [
                                    new docx_1.TextRun({ text: 'Saveetha Institute of Medical and Technical Sciences', size: 19, font: 'Times New Roman' }),
                                ],
                            }),
                            new docx_1.Paragraph({
                                alignment: docx_1.AlignmentType.CENTER,
                                keepLines: true,
                                keepNext: true,
                                spacing: { before: 0, after: 0, line: 190, lineRule: docx_1.LineRuleType.EXACTLY },
                                children: [
                                    new docx_1.TextRun({ text: 'Chennai - 602105', size: 19, font: 'Times New Roman' }),
                                ],
                            }),
                        ],
                        columnSpan: 4,
                        width: { size: 6818, type: docx_1.WidthType.DXA },
                        verticalAlign: docx_1.VerticalAlign.CENTER,
                        borders: noBorders(),
                    }),
                    // Right logo
                    new docx_1.TableCell({
                        children: rightLogoBuffer
                            ? [
                                new docx_1.Paragraph({
                                    alignment: docx_1.AlignmentType.RIGHT,
                                    keepLines: true,
                                    keepNext: true,
                                    children: [
                                        new docx_1.ImageRun({
                                            data: rightLogoBuffer,
                                            transformation: { width: 48, height: 48 },
                                            type: rightLogoType,
                                        }),
                                    ],
                                }),
                            ]
                            : [new docx_1.Paragraph('')],
                        width: { size: 1704, type: docx_1.WidthType.DXA },
                        verticalAlign: docx_1.VerticalAlign.CENTER,
                        borders: noBorders(),
                        margins: { left: 0, right: 240, top: 0, bottom: 0 },
                    }),
                ],
            }),
            // 2. Student Details Row 1
            new docx_1.TableRow({
                cantSplit: true,
                children: [
                    new docx_1.TableCell({
                        children: [
                            new docx_1.Paragraph({
                                keepLines: true,
                                keepNext: true,
                                spacing: { before: 0, after: 0, line: 200, lineRule: docx_1.LineRuleType.EXACTLY },
                                children: [
                                    new docx_1.TextRun({ text: 'Student Name: ', bold: true, size: 20, font: 'Times New Roman' }),
                                    new docx_1.TextRun({ text: data.studentName, size: 20, font: 'Times New Roman', ...getDocxStyle(false, getFieldEmphasis(data.studentNameStyle, data.textEmphasis)) }),
                                ],
                            }),
                        ],
                        columnSpan: 4,
                        width: { size: 6818, type: docx_1.WidthType.DXA },
                        borders: noBorders(),
                        margins: { left: 240, right: 240, top: 60, bottom: 60 },
                    }),
                    new docx_1.TableCell({
                        children: [
                            new docx_1.Paragraph({
                                keepLines: true,
                                keepNext: true,
                                spacing: { before: 0, after: 0, line: 200, lineRule: docx_1.LineRuleType.EXACTLY },
                                children: [
                                    new docx_1.TextRun({ text: 'Reg. No.: ', bold: true, size: 20, font: 'Times New Roman' }),
                                    new docx_1.TextRun({ text: data.registerNumber, size: 20, font: 'Times New Roman', ...getDocxStyle(false, getFieldEmphasis(data.registerNumberStyle, data.textEmphasis)) }),
                                ],
                            }),
                        ],
                        columnSpan: 2,
                        width: { size: 3408, type: docx_1.WidthType.DXA },
                        borders: noBorders(),
                        margins: { left: 240, right: 240, top: 60, bottom: 60 },
                    }),
                ],
            }),
            // 3. Student Details Row 2
            new docx_1.TableRow({
                cantSplit: true,
                children: [
                    new docx_1.TableCell({
                        children: [
                            new docx_1.Paragraph({
                                keepLines: true,
                                keepNext: true,
                                spacing: { before: 0, after: 0, line: 200, lineRule: docx_1.LineRuleType.EXACTLY },
                                children: [
                                    new docx_1.TextRun({ text: 'Course Code: ', bold: true, size: 20, font: 'Times New Roman' }),
                                    new docx_1.TextRun({ text: data.courseCode, size: 20, font: 'Times New Roman', ...getDocxStyle(false, getFieldEmphasis(data.courseCodeStyle, data.textEmphasis)) }),
                                ],
                            }),
                        ],
                        columnSpan: 4,
                        width: { size: 6818, type: docx_1.WidthType.DXA },
                        borders: noBorders(),
                        margins: { left: 240, right: 240, top: 60, bottom: 60 },
                    }),
                    new docx_1.TableCell({
                        children: [
                            new docx_1.Paragraph({
                                keepLines: true,
                                keepNext: true,
                                spacing: { before: 0, after: 0, line: 200, lineRule: docx_1.LineRuleType.EXACTLY },
                                children: [
                                    new docx_1.TextRun({ text: 'Slot: ', bold: true, size: 20, font: 'Times New Roman' }),
                                    new docx_1.TextRun({ text: data.slot, size: 20, font: 'Times New Roman', ...getDocxStyle(false, getFieldEmphasis(data.slotStyle, data.textEmphasis)) }),
                                ],
                            }),
                        ],
                        columnSpan: 2,
                        width: { size: 3408, type: docx_1.WidthType.DXA },
                        borders: noBorders(),
                        margins: { left: 240, right: 240, top: 60, bottom: 60 },
                    }),
                ],
            }),
            // 4. Student Details Row 3
            new docx_1.TableRow({
                cantSplit: true,
                children: [
                    new docx_1.TableCell({
                        children: [
                            new docx_1.Paragraph({
                                keepLines: true,
                                keepNext: true,
                                spacing: { before: 0, after: 0, line: 200, lineRule: docx_1.LineRuleType.EXACTLY },
                                children: [
                                    new docx_1.TextRun({ text: 'Course Name: ', bold: true, size: 20, font: 'Times New Roman' }),
                                    new docx_1.TextRun({ text: data.courseName, size: 20, font: 'Times New Roman', ...getDocxStyle(false, getFieldEmphasis(data.courseNameStyle, data.textEmphasis)) }),
                                ],
                            }),
                        ],
                        columnSpan: 6,
                        width: { size: PRINTABLE_WIDTH_TWIPS, type: docx_1.WidthType.DXA },
                        borders: noBorders(),
                        margins: { left: 240, right: 240, top: 60, bottom: 60 },
                    }),
                ],
            }),
            // 5. Student Details Row 4
            new docx_1.TableRow({
                cantSplit: true,
                children: [
                    new docx_1.TableCell({
                        children: [
                            new docx_1.Paragraph({
                                keepLines: true,
                                keepNext: true,
                                spacing: { before: 0, after: 0, line: 200, lineRule: docx_1.LineRuleType.EXACTLY },
                                children: [
                                    new docx_1.TextRun({ text: 'Course Faculty: ', bold: true, size: 20, font: 'Times New Roman' }),
                                    new docx_1.TextRun({ text: data.facultyName, size: 20, font: 'Times New Roman', ...getDocxStyle(false, getFieldEmphasis(data.facultyNameStyle, data.textEmphasis)) }),
                                ],
                            }),
                        ],
                        columnSpan: 6,
                        width: { size: PRINTABLE_WIDTH_TWIPS, type: docx_1.WidthType.DXA },
                        borders: noBorders(),
                        margins: { left: 240, right: 240, top: 60, bottom: 60 },
                    }),
                ],
            }),
        ],
    });
    // Spacer between Info Table and Content Table (10pt exact gap)
    const infoToContentSpacer = new docx_1.Paragraph({
        spacing: { before: 0, after: 200, line: 240, lineRule: docx_1.LineRuleType.AUTO },
        children: [],
    });
    // === CONTENT TABLE (Borders on Content Cell Enclosure) ===
    const contentTable = new docx_1.Table({
        layout: docx_1.TableLayoutType.FIXED,
        width: { size: PRINTABLE_WIDTH_TWIPS, type: docx_1.WidthType.DXA },
        columnWidths: colWidths,
        margins: { top: 0, bottom: 0, left: 0, right: 0 },
        borders: {
            top: { style: docx_1.BorderStyle.NONE },
            bottom: { style: docx_1.BorderStyle.NONE },
            left: { style: docx_1.BorderStyle.NONE },
            right: { style: docx_1.BorderStyle.NONE },
            insideHorizontal: { style: docx_1.BorderStyle.NONE },
            insideVertical: { style: docx_1.BorderStyle.NONE },
        },
        rows: [
            // 1. Project Title Row
            new docx_1.TableRow({
                cantSplit: true,
                children: [
                    new docx_1.TableCell({
                        children: [
                            new docx_1.Paragraph({
                                keepLines: true,
                                keepNext: true,
                                spacing: { before: 0, after: 0, line: 200, lineRule: docx_1.LineRuleType.EXACTLY },
                                children: [
                                    new docx_1.TextRun({ text: 'Project Title: ', bold: true, size: 20, font: 'Times New Roman' }),
                                    new docx_1.TextRun({
                                        text: data.projectTitle.toUpperCase(),
                                        size: 20,
                                        font: 'Times New Roman',
                                        ...getDocxStyle(true, data.textEmphasis),
                                    }),
                                ],
                            }),
                        ],
                        columnSpan: 6,
                        width: { size: PRINTABLE_WIDTH_TWIPS, type: docx_1.WidthType.DXA },
                        margins: { left: 240, right: 240, top: 140, bottom: 140 }, // 7 pt top and bottom, total 280 twips
                        verticalAlign: docx_1.VerticalAlign.CENTER,
                        borders: {
                            top: { style: docx_1.BorderStyle.SINGLE, size: 6, color: '000000' },
                            bottom: { style: docx_1.BorderStyle.SINGLE, size: 6, color: '000000' },
                            left: { style: docx_1.BorderStyle.SINGLE, size: 6, color: '000000' },
                            right: { style: docx_1.BorderStyle.SINGLE, size: 6, color: '000000' },
                        },
                    }),
                ],
            }),
            // 2. Photographs Header Row (16pt height)
            new docx_1.TableRow({
                cantSplit: true,
                children: [
                    new docx_1.TableCell({
                        children: [
                            new docx_1.Paragraph({
                                keepLines: true,
                                keepNext: true,
                                spacing: { before: 0, after: 0, line: 170, lineRule: docx_1.LineRuleType.EXACTLY },
                                children: [
                                    new docx_1.TextRun({ text: 'Module Photographs: ', bold: true, size: 17, font: 'Times New Roman' }),
                                    new docx_1.TextRun({ text: photoSubtitle, size: 17, font: 'Times New Roman' }),
                                ],
                            }),
                        ],
                        columnSpan: 6,
                        width: { size: PRINTABLE_WIDTH_TWIPS, type: docx_1.WidthType.DXA },
                        margins: { left: 240, right: 240, top: 75, bottom: 75 }, // 3.75 pt top and bottom, total 150 twips
                        verticalAlign: docx_1.VerticalAlign.CENTER,
                        borders: {
                            top: { style: docx_1.BorderStyle.NONE },
                            bottom: { style: docx_1.BorderStyle.NONE },
                            left: { style: docx_1.BorderStyle.SINGLE, size: 6, color: '000000' },
                            right: { style: docx_1.BorderStyle.SINGLE, size: 6, color: '000000' },
                        },
                    }),
                ],
            }),
            // 3. Image Row (146pt height)
            new docx_1.TableRow({
                cantSplit: true,
                children: imgCells,
            }),
            // 4. Descriptions Row (Dynamic AUTO Height)
            new docx_1.TableRow({
                cantSplit: true,
                children: [
                    new docx_1.TableCell({
                        children: descriptionParagraphs,
                        columnSpan: 6,
                        width: { size: PRINTABLE_WIDTH_TWIPS, type: docx_1.WidthType.DXA },
                        margins: {
                            top: 160, // 8pt padding top
                            bottom: 160, // 8pt padding bottom
                            left: 240, // 12pt padding left
                            right: 240, // 12pt padding right
                        },
                        borders: {
                            top: { style: docx_1.BorderStyle.NONE },
                            bottom: { style: docx_1.BorderStyle.SINGLE, size: 6, color: '000000' },
                            left: { style: docx_1.BorderStyle.SINGLE, size: 6, color: '000000' },
                            right: { style: docx_1.BorderStyle.SINGLE, size: 6, color: '000000' },
                        },
                    }),
                ],
            }),
        ],
    });
    // Dynamic spacer pushing signatures to the bottom of Page 1 (No blank spacer rows inside tables)
    const signaturesSpacer = new docx_1.Paragraph({
        spacing: { before: sigSpacingTwips, after: 0, line: 240, lineRule: docx_1.LineRuleType.AUTO },
        children: [],
    });
    // === SIGNATURES TABLE (No Borders) ===
    const signaturesTable = new docx_1.Table({
        layout: docx_1.TableLayoutType.FIXED,
        width: { size: PRINTABLE_WIDTH_TWIPS, type: docx_1.WidthType.DXA },
        columnWidths: colWidths,
        margins: { top: 0, bottom: 0, left: 0, right: 0 },
        borders: {
            top: { style: docx_1.BorderStyle.NONE },
            bottom: { style: docx_1.BorderStyle.NONE },
            left: { style: docx_1.BorderStyle.NONE },
            right: { style: docx_1.BorderStyle.NONE },
            insideHorizontal: { style: docx_1.BorderStyle.NONE },
            insideVertical: { style: docx_1.BorderStyle.NONE },
        },
        rows: [
            new docx_1.TableRow({
                cantSplit: true,
                children: [
                    // Student Signature
                    new docx_1.TableCell({
                        children: [
                            new docx_1.Paragraph({
                                keepLines: true,
                                keepNext: true,
                                spacing: { before: 0, after: 0, line: 200, lineRule: docx_1.LineRuleType.EXACTLY },
                                children: [
                                    new docx_1.TextRun({ text: 'Student Signature', bold: true, size: 20, font: 'Times New Roman' }),
                                ],
                            }),
                        ],
                        columnSpan: 3,
                        width: { size: 5113, type: docx_1.WidthType.DXA },
                        borders: noBorders(),
                        margins: { left: 240, right: 240, top: 100, bottom: 100 }, // 5 pt top/bottom, total 200 twips
                    }),
                    // Guide Signature
                    new docx_1.TableCell({
                        children: [
                            new docx_1.Paragraph({
                                alignment: docx_1.AlignmentType.RIGHT,
                                keepLines: true,
                                keepNext: true,
                                spacing: { before: 0, after: 0, line: 200, lineRule: docx_1.LineRuleType.EXACTLY },
                                children: [
                                    new docx_1.TextRun({ text: 'Guide Signature', bold: true, size: 20, font: 'Times New Roman' }),
                                ],
                            }),
                        ],
                        columnSpan: 3,
                        width: { size: 5113, type: docx_1.WidthType.DXA },
                        borders: noBorders(),
                        margins: { left: 240, right: 240, top: 100, bottom: 100 },
                    }),
                ],
            }),
        ],
    });
    // Trailing tiny 1-twip paragraph to absorb Word's trailing empty paragraph post-table
    const trailingTinyParagraph = new docx_1.Paragraph({
        spacing: { before: 0, after: 0, line: 1, lineRule: docx_1.LineRuleType.EXACTLY },
        children: [
            new docx_1.TextRun({
                text: '',
                size: 1,
            }),
        ],
    });
    // === BUILD DOCUMENT ===
    const doc = new docx_1.Document({
        sections: [
            {
                properties: {
                    page: {
                        size: {
                            width: PAGE_WIDTH_TWIPS,
                            height: 16838, // A4 height (exactly 841.9 pt)
                        },
                        margin: {
                            top: TOP_MARGIN_TWIPS,
                            bottom: BOTTOM_MARGIN_TWIPS,
                            left: SIDE_MARGIN_TWIPS,
                            right: SIDE_MARGIN_TWIPS,
                        },
                    },
                },
                children: [
                    infoTable,
                    infoToContentSpacer,
                    contentTable,
                    signaturesSpacer,
                    signaturesTable,
                    trailingTinyParagraph,
                ],
            },
        ],
    });
    const buffer = await docx_1.Packer.toBuffer(doc);
    return Buffer.from(buffer);
}
function noBorders() {
    return {
        top: { style: docx_1.BorderStyle.NONE },
        bottom: { style: docx_1.BorderStyle.NONE },
        left: { style: docx_1.BorderStyle.NONE },
        right: { style: docx_1.BorderStyle.NONE },
    };
}
function allSolidBorders() {
    return {
        top: { style: docx_1.BorderStyle.SINGLE, size: 4, color: '000000' },
        bottom: { style: docx_1.BorderStyle.SINGLE, size: 4, color: '000000' },
        left: { style: docx_1.BorderStyle.SINGLE, size: 4, color: '000000' },
        right: { style: docx_1.BorderStyle.SINGLE, size: 4, color: '000000' },
    };
}
function splitModuleDescription(desc) {
    const match = desc.match(/^.*?[.!?](\s|$)/);
    if (match) {
        const firstSentence = match[0].trim();
        const remainingText = desc.substring(match[0].length).trim();
        return { firstSentence, remainingText: remainingText || firstSentence };
    }
    return { firstSentence: desc, remainingText: desc };
}
function getDocxStyle(isBoldByDefault, emphasis) {
    const isBold = isBoldByDefault || emphasis === 'bold' || emphasis === 'bold_italic';
    const isItalic = emphasis === 'italic' || emphasis === 'bold_italic';
    return { bold: isBold, italic: isItalic };
}
function getFieldEmphasis(fieldStyle, globalStyle) {
    if (fieldStyle && fieldStyle !== 'normal') {
        return fieldStyle;
    }
    return globalStyle || 'normal';
}
//# sourceMappingURL=docxService.js.map