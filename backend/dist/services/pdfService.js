"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TIMES_ROMAN_WIDTHS = void 0;
exports.generatePDFDocument = generatePDFDocument;
exports.getTextWidth = getTextWidth;
exports.wrapText = wrapText;
exports.solveLayout = solveLayout;
exports.getPdfFont = getPdfFont;
const pdf_lib_1 = require("pdf-lib");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
// Layout constants - matched exactly to the master template
const PAGE_WIDTH = 595.28; // A4 width in points
const PAGE_HEIGHT = 841.89; // A4 height in points
const MARGIN = 42; // Left/Right margin
const TOP_MARGIN = 36;
const BOTTOM_MARGIN = 30;
const BORDER_MARGIN = 30;
const CONTENT_WIDTH = PAGE_WIDTH - 2 * MARGIN;
const BLUE = (0, pdf_lib_1.rgb)(0, 0.2, 0.5);
const BLACK = (0, pdf_lib_1.rgb)(0, 0, 0);
const DARK_GRAY = (0, pdf_lib_1.rgb)(0.2, 0.2, 0.2);
const LIGHT_GRAY = (0, pdf_lib_1.rgb)(0.85, 0.85, 0.85);
async function generatePDFDocument(data) {
    // Sanitize all string fields to prevent WinAnsi encoding crashes
    data.studentName = sanitizeTextForPDF(data.studentName);
    data.registerNumber = sanitizeTextForPDF(data.registerNumber);
    data.courseCode = sanitizeTextForPDF(data.courseCode);
    data.slot = sanitizeTextForPDF(data.slot);
    data.courseName = sanitizeTextForPDF(data.courseName);
    data.facultyName = sanitizeTextForPDF(data.facultyName);
    data.projectTitle = sanitizeTextForPDF(data.projectTitle);
    if (data.descriptions) {
        data.descriptions.projectDescription = sanitizeTextForPDF(data.descriptions.projectDescription);
        data.descriptions.moduleTitle = sanitizeTextForPDF(data.descriptions.moduleTitle);
        data.descriptions.moduleDescription = sanitizeTextForPDF(data.descriptions.moduleDescription);
        data.descriptions.studentContribution = sanitizeTextForPDF(data.descriptions.studentContribution);
    }
    const pdfDoc = await pdf_lib_1.PDFDocument.create();
    // Embed Times New Roman fonts for exact replica layout
    const timesRoman = await pdfDoc.embedFont(pdf_lib_1.StandardFonts.TimesRoman);
    const timesBold = await pdfDoc.embedFont(pdf_lib_1.StandardFonts.TimesRomanBold);
    const timesItalic = await pdfDoc.embedFont(pdf_lib_1.StandardFonts.TimesRomanItalic);
    const timesBoldItalic = await pdfDoc.embedFont(pdf_lib_1.StandardFonts.TimesRomanBoldItalic);
    // Load logos
    const logosDir = path_1.default.join(__dirname, '..', '..', 'public', 'logos');
    let leftLogo = null;
    let rightLogo = null;
    const leftLogoPath = path_1.default.join(logosDir, 'saveetha-logo.png');
    const rightLogoPath = path_1.default.join(logosDir, 'simats-logo.png');
    if (fs_1.default.existsSync(leftLogoPath)) {
        try {
            const leftLogoBytes = fs_1.default.readFileSync(leftLogoPath);
            try {
                leftLogo = await pdfDoc.embedPng(leftLogoBytes);
            }
            catch {
                leftLogo = await pdfDoc.embedJpg(leftLogoBytes);
            }
        }
        catch (e) {
            console.warn('Could not load left logo:', e);
        }
    }
    if (fs_1.default.existsSync(rightLogoPath)) {
        try {
            const rightLogoBytes = fs_1.default.readFileSync(rightLogoPath);
            try {
                rightLogo = await pdfDoc.embedPng(rightLogoBytes);
            }
            catch {
                rightLogo = await pdfDoc.embedJpg(rightLogoBytes);
            }
        }
        catch (e) {
            console.warn('Could not load right logo:', e);
        }
    }
    // Embed uploaded images (exactly 3)
    const embeddedImages = [];
    for (const imgBuffer of data.images) {
        try {
            try {
                const img = await pdfDoc.embedPng(imgBuffer);
                embeddedImages.push(img);
            }
            catch {
                const img = await pdfDoc.embedJpg(imgBuffer);
                embeddedImages.push(img);
            }
        }
        catch (e) {
            console.error('Failed to embed image:', e);
        }
    }
    // Create exactly ONE page - STICT SINGLE-PAGE RULE
    const page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
    // Draw the double page border
    drawPageBorder(page);
    let y = PAGE_HEIGHT - TOP_MARGIN;
    const fonts = {
        roman: timesRoman,
        bold: timesBold,
        italic: timesItalic,
        boldItalic: timesBoldItalic,
    };
    // === HEADER SECTION ===
    y = drawHeader(page, timesBold, timesRoman, leftLogo, rightLogo, y);
    // === DETAILS SECTION (Matched to template spacing) ===
    y = drawDetailsSection(page, fonts, data, y);
    const tableStartY = y - 10;
    // === PROJECT TITLE ROW ===
    const titleRowEndY = drawProjectTitleRow(page, fonts, data.projectTitle, data.textEmphasis, tableStartY);
    // Draw separator line below Project Title
    drawHorizontalLine(page, titleRowEndY);
    // === MODULE PHOTOGRAPHS ROW ===
    const photoRowEndY = drawPhotographsRow(page, timesBold, timesRoman, embeddedImages, titleRowEndY);
    // Draw separator line below Photographs
    drawHorizontalLine(page, photoRowEndY);
    // === FOOTER (SIGNATURES) ===
    // Draw signatures aligned at the absolute bottom with no line above them
    drawSignatures(page, timesBold);
    const minY = BORDER_MARGIN + 70;
    // === DESCRIPTION ROW ===
    // Split module description into introduction (first sentence) and detailed operability
    const { firstSentence, remainingText } = splitModuleDescription(data.descriptions.moduleDescription);
    const descRowEndY = drawDescriptionRow(page, fonts, data, firstSentence, remainingText, photoRowEndY, minY);
    // Draw the single outer border box enclosing the table rows
    const tableHeight = tableStartY - (descRowEndY - 8);
    page.drawRectangle({
        x: MARGIN,
        y: descRowEndY - 8,
        width: CONTENT_WIDTH,
        height: tableHeight,
        borderColor: BLACK,
        borderWidth: 1,
        color: undefined,
    });
    return pdfDoc.save();
}
function drawPageBorder(page) {
    const { width, height } = page.getSize();
    // Outer border (double line border)
    page.drawRectangle({
        x: BORDER_MARGIN,
        y: BORDER_MARGIN,
        width: width - 2 * BORDER_MARGIN,
        height: height - 2 * BORDER_MARGIN,
        borderColor: BLUE,
        borderWidth: 2,
        color: undefined,
    });
    // Inner border
    page.drawRectangle({
        x: BORDER_MARGIN + 3,
        y: BORDER_MARGIN + 3,
        width: width - 2 * (BORDER_MARGIN + 3),
        height: height - 2 * (BORDER_MARGIN + 3),
        borderColor: BLUE,
        borderWidth: 0.5,
        color: undefined,
    });
}
function drawHeader(page, boldFont, regularFont, leftLogo, rightLogo, y) {
    const logoSize = 48;
    const logoY = y - logoSize;
    // Left logo
    if (leftLogo) {
        const dims = leftLogo.scaleToFit(logoSize, logoSize);
        page.drawImage(leftLogo, {
            x: MARGIN + 10,
            y: logoY,
            width: dims.width,
            height: dims.height,
        });
    }
    // Right logo
    if (rightLogo) {
        const dims = rightLogo.scaleToFit(logoSize, logoSize);
        page.drawImage(rightLogo, {
            x: PAGE_WIDTH - MARGIN - dims.width - 10,
            y: logoY,
            width: dims.width,
            height: dims.height,
        });
    }
    // Title text - centered using Times New Roman
    const title1 = 'SIMATS ENGINEERING';
    const title1Width = boldFont.widthOfTextAtSize(title1, 13);
    page.drawText(title1, {
        x: (PAGE_WIDTH - title1Width) / 2,
        y: y - 16,
        size: 13,
        font: boldFont,
        color: BLACK,
    });
    const title2 = 'Saveetha Institute of Medical and Technical Sciences';
    const title2Width = regularFont.widthOfTextAtSize(title2, 9.5);
    page.drawText(title2, {
        x: (PAGE_WIDTH - title2Width) / 2,
        y: y - 28,
        size: 9.5,
        font: regularFont,
        color: BLACK,
    });
    const title3 = 'Chennai - 602105';
    const title3Width = regularFont.widthOfTextAtSize(title3, 9.5);
    page.drawText(title3, {
        x: (PAGE_WIDTH - title3Width) / 2,
        y: y - 40,
        size: 9.5,
        font: regularFont,
        color: BLACK,
    });
    return y - logoSize - 10;
}
function drawDetailsSection(page, fonts, data, y) {
    const lineSpacing = 16;
    let currentY = y;
    const getEmphasis = (fieldStyle) => {
        if (fieldStyle && fieldStyle !== 'normal') {
            return fieldStyle;
        }
        return data.textEmphasis || 'normal';
    };
    const getFontForField = (fieldStyle) => {
        return getPdfFont(fonts.roman, fonts.bold, fonts.italic, fonts.boldItalic, false, getEmphasis(fieldStyle));
    };
    const drawRow = (label1, val1, font1, label2, val2, font2) => {
        const x1 = MARGIN + 10;
        // Col 1
        page.drawText(label1, { x: x1, y: currentY, size: 10, font: fonts.bold, color: BLACK });
        const labelWidth = fonts.bold.widthOfTextAtSize(label1, 10);
        page.drawText(val1, { x: x1 + labelWidth + 3, y: currentY, size: 10, font: font1, color: BLACK });
        // Col 2
        if (label2 && val2 !== undefined && font2) {
            const x2 = PAGE_WIDTH - MARGIN - 170;
            page.drawText(label2, { x: x2, y: currentY, size: 10, font: fonts.bold, color: BLACK });
            const labelWidth2 = fonts.bold.widthOfTextAtSize(label2, 10);
            page.drawText(val2, { x: x2 + labelWidth2 + 3, y: currentY, size: 10, font: font2, color: BLACK });
        }
        currentY -= lineSpacing;
    };
    drawRow('Student Name: ', data.studentName, getFontForField(data.studentNameStyle), 'Reg. No.: ', data.registerNumber, getFontForField(data.registerNumberStyle));
    drawRow('Course Code: ', data.courseCode, getFontForField(data.courseCodeStyle), 'Slot: ', data.slot, getFontForField(data.slotStyle));
    drawRow('Course Name: ', data.courseName, getFontForField(data.courseNameStyle));
    drawRow('Course Faculty: ', data.facultyName, getFontForField(data.facultyNameStyle));
    return currentY;
}
function drawProjectTitleRow(page, fonts, projectTitle, emphasis, y) {
    const boxHeight = 24;
    const boxY = y - boxHeight;
    // Draw title content inside the box
    const labelText = 'Project Title: ';
    page.drawText(labelText, {
        x: MARGIN + 8,
        y: boxY + 7,
        size: 10,
        font: fonts.bold,
        color: BLACK,
    });
    const labelWidth = fonts.bold.widthOfTextAtSize(labelText, 10);
    const valFont = getPdfFont(fonts.roman, fonts.bold, fonts.italic, fonts.boldItalic, true, emphasis);
    // Title value is rendered bold and uppercase to match template
    page.drawText(projectTitle.toUpperCase(), {
        x: MARGIN + 8 + labelWidth,
        y: boxY + 7,
        size: 10,
        font: valFont,
        color: BLACK,
    });
    return boxY;
}
function drawPhotographsRow(page, boldFont, regularFont, images, y) {
    const boxHeight = 162;
    const boxY = y - boxHeight;
    // Section title inside box header
    const sectionLabel = 'Module Photographs: ';
    page.drawText(sectionLabel, {
        x: MARGIN + 8,
        y: y - 16,
        size: 8.5,
        font: boldFont,
        color: BLACK,
    });
    const labelWidth = boldFont.widthOfTextAtSize(sectionLabel, 8.5);
    const subtitle = '(3 photographs - Module Photo, Individual student contribution module work in the project and presentation image)';
    page.drawText(subtitle, {
        x: MARGIN + 8 + labelWidth,
        y: y - 16,
        size: 8.5,
        font: regularFont,
        color: BLACK,
    });
    // Render exactly 3 photos side by side
    if (images.length === 3) {
        const gap = 12;
        const availableWidth = CONTENT_WIDTH - 16 - (2 * gap);
        const imgWidth = availableWidth / 3;
        const imgHeight = 120;
        for (let i = 0; i < 3; i++) {
            const img = images[i];
            const dims = img.scaleToFit(imgWidth, imgHeight);
            const imgX = MARGIN + 8 + i * (imgWidth + gap);
            const imgY = boxY + 8 + (imgHeight - dims.height) / 2;
            // Draw photo inner border
            page.drawRectangle({
                x: imgX - 1,
                y: imgY - 1,
                width: dims.width + 2,
                height: dims.height + 2,
                borderColor: LIGHT_GRAY,
                borderWidth: 0.5,
                color: undefined,
            });
            page.drawImage(img, {
                x: imgX,
                y: imgY,
                width: dims.width,
                height: dims.height,
            });
        }
    }
    return boxY;
}
function drawDescriptionRow(page, fonts, data, moduleIntro, moduleDetails, startY, minY) {
    const maxWidth = CONTENT_WIDTH - 24; // 12pt padding on left/right inside the 511.28 pt width box
    const maxHeight = startY - minY;
    const fit = solveLayout(data.descriptions.projectDescription, moduleIntro, moduleDetails, data.descriptions.studentContribution, maxWidth, maxHeight);
    let currentY = startY - 8;
    const headerFont = getPdfFont(fonts.roman, fonts.bold, fonts.italic, fonts.boldItalic, true, data.textEmphasis);
    const textFont = getPdfFont(fonts.roman, fonts.bold, fonts.italic, fonts.boldItalic, false, data.textEmphasis);
    // 1. Project Description block
    currentY -= fit.titleSpacing;
    page.drawText('Project Description:', {
        x: MARGIN + 12,
        y: currentY,
        size: fit.fontSize,
        font: headerFont,
        color: BLACK,
    });
    for (const line of fit.projectDescLines) {
        currentY -= fit.lineSpacing;
        page.drawText(line, {
            x: MARGIN + 12,
            y: currentY,
            size: fit.fontSize,
            font: textFont,
            color: BLACK,
        });
    }
    currentY -= fit.gapHeight;
    // 2. Module Header and intro sentence
    currentY -= fit.titleSpacing;
    const moduleTitle = data.descriptions.moduleTitle || data.descriptions.moduleName || 'Core Module';
    const selectedModule = data.moduleNumber || 'Module-1';
    page.drawText(`${selectedModule}: ${moduleTitle.toUpperCase()}`, {
        x: MARGIN + 12,
        y: currentY,
        size: fit.fontSize,
        font: headerFont,
        color: BLACK,
    });
    for (const line of fit.moduleIntroLines) {
        currentY -= fit.lineSpacing;
        page.drawText(line, {
            x: MARGIN + 12,
            y: currentY,
            size: fit.fontSize,
            font: textFont,
            color: BLACK,
        });
    }
    currentY -= fit.gapHeight;
    // 3. Module Operation detailed block
    currentY -= fit.titleSpacing;
    page.drawText('Module Description:', {
        x: MARGIN + 12,
        y: currentY,
        size: fit.fontSize,
        font: headerFont,
        color: BLACK,
    });
    for (const line of fit.moduleDetailLines) {
        currentY -= fit.lineSpacing;
        page.drawText(line, {
            x: MARGIN + 12,
            y: currentY,
            size: fit.fontSize,
            font: textFont,
            color: BLACK,
        });
    }
    currentY -= fit.gapHeight;
    // 4. Student Contribution block
    currentY -= fit.titleSpacing;
    page.drawText('Student Contribution:', {
        x: MARGIN + 12,
        y: currentY,
        size: fit.fontSize,
        font: headerFont,
        color: BLACK,
    });
    for (const line of fit.studentContribLines) {
        currentY -= fit.lineSpacing;
        page.drawText(line, {
            x: MARGIN + 12,
            y: currentY,
            size: fit.fontSize,
            font: textFont,
            color: BLACK,
        });
    }
    return currentY;
}
function drawSignatures(page, boldFont) {
    const sigY = BORDER_MARGIN + 20;
    // Match master template: Left and Right aligned text without signature lines
    page.drawText('Student Signature', {
        x: MARGIN + 10,
        y: sigY,
        size: 10,
        font: boldFont,
        color: BLACK,
    });
    page.drawText('Guide Signature', {
        x: PAGE_WIDTH - MARGIN - 80,
        y: sigY,
        size: 10,
        font: boldFont,
        color: BLACK,
    });
}
function drawHorizontalLine(page, y) {
    page.drawLine({
        start: { x: MARGIN, y },
        end: { x: PAGE_WIDTH - MARGIN, y },
        color: BLACK,
        thickness: 0.5,
    });
}
exports.TIMES_ROMAN_WIDTHS = {
    ' ': 250, '!': 333, '"': 408, '#': 500, '$': 500, '%': 833, '&': 778, "'": 333,
    '(': 333, ')': 333, '*': 500, '+': 564, ',': 250, '-': 333, '.': 250, '/': 278,
    '0': 500, '1': 500, '2': 500, '3': 500, '4': 500, '5': 500, '6': 500, '7': 500,
    '8': 500, '9': 500, ':': 278, ';': 278, '<': 564, '=': 564, '>': 564, '?': 444,
    '@': 921, 'A': 722, 'B': 667, 'C': 667, 'D': 722, 'E': 611, 'F': 556, 'G': 722,
    'H': 722, 'I': 333, 'J': 389, 'K': 722, 'L': 611, 'M': 889, 'N': 722, 'O': 722,
    'P': 556, 'Q': 722, 'R': 667, 'S': 556, 'T': 611, 'U': 722, 'V': 722, 'W': 944,
    'X': 722, 'Y': 722, 'Z': 611, '[': 333, '\\': 278, ']': 333, '^': 469, '_': 500,
    '`': 333, 'a': 500, 'b': 500, 'c': 444, 'd': 500, 'e': 444, 'f': 333, 'g': 500,
    'h': 500, 'i': 278, 'j': 278, 'k': 500, 'l': 278, 'm': 778, 'n': 500, 'o': 500,
    'p': 500, 'q': 500, 'r': 333, 's': 389, 't': 278, 'u': 500, 'v': 500, 'w': 722,
    'x': 500, 'y': 500, 'z': 444, '{': 400, '|': 278, '}': 400, '~': 564
};
function getTextWidth(text, fontSize) {
    let width = 0;
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        const w = exports.TIMES_ROMAN_WIDTHS[char] ?? 500;
        width += w;
    }
    return (width / 1000) * fontSize;
}
function wrapText(text, fontSize, maxWidth) {
    if (!text)
        return [];
    const words = text.split(' ');
    const lines = [];
    let currentLine = '';
    for (const word of words) {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        const testWidth = getTextWidth(testLine, fontSize);
        if (testWidth > maxWidth && currentLine) {
            lines.push(currentLine);
            currentLine = word;
        }
        else {
            currentLine = testLine;
        }
    }
    if (currentLine) {
        lines.push(currentLine);
    }
    return lines;
}
function solveLayout(projectDescription, moduleIntro, moduleDetails, studentContribution, maxWidth, maxHeight) {
    let bestParams = null;
    for (let fSize = 12.0; fSize >= 9.0; fSize -= 0.05) {
        const ratioStart = 1.45;
        const ratioEnd = 1.15;
        const ratioStep = 0.05;
        const gapStart = 12;
        const gapEnd = 4;
        const gapStep = 1;
        for (let ratio = ratioStart; ratio >= ratioEnd; ratio -= ratioStep) {
            for (let gap = gapStart; gap >= gapEnd; gap -= gapStep) {
                const lineSpacing = fSize * ratio;
                const titleSpacing = fSize * ratio + 2;
                const pLines = wrapText(projectDescription, fSize, maxWidth);
                const mIntroLines = wrapText(moduleIntro, fSize, maxWidth);
                const mDetailLines = wrapText(moduleDetails, fSize, maxWidth);
                const sLines = wrapText(studentContribution, fSize, maxWidth);
                const totalHeight = 8 + // Top Padding
                    (titleSpacing + pLines.length * lineSpacing + gap) +
                    (titleSpacing + mIntroLines.length * lineSpacing + gap) +
                    (titleSpacing + mDetailLines.length * lineSpacing + gap) +
                    (titleSpacing + sLines.length * lineSpacing) +
                    8; // Bottom Padding
                const params = {
                    fontSize: fSize,
                    lineSpacing,
                    titleSpacing,
                    gapHeight: gap,
                    projectDescLines: pLines,
                    moduleIntroLines: mIntroLines,
                    moduleDetailLines: mDetailLines,
                    studentContribLines: sLines,
                    totalHeight
                };
                if (totalHeight <= maxHeight) {
                    return params;
                }
                bestParams = params;
            }
        }
    }
    return bestParams;
}
// Split logic separating first sentence from remainder
function splitModuleDescription(desc) {
    const match = desc.match(/^.*?[.!?](\s|$)/);
    if (match) {
        const firstSentence = match[0].trim();
        const remainingText = desc.substring(match[0].length).trim();
        return { firstSentence, remainingText: remainingText || firstSentence };
    }
    return { firstSentence: desc, remainingText: desc };
}
// Sanitization to prevent standard standard-fonts WinAnsi encoding crashes
function sanitizeTextForPDF(text) {
    if (!text)
        return '';
    return text
        .replace(/\r\n/g, ' ')
        .replace(/[\r\n]/g, ' ')
        .replace(/[\u201C\u201D]/g, '"') // Smart double quotes
        .replace(/[\u2018\u2019]/g, "'") // Smart single quotes
        .replace(/[\u2013\u2014]/g, '-') // En-dash and em-dash
        .split('')
        .filter(char => {
        const code = char.charCodeAt(0);
        // WinAnsi encoding supports printable ASCII (32-126) and Western European (160-255)
        return (code >= 32 && code <= 126) || (code >= 160 && code <= 255);
    })
        .join('')
        .replace(/\s+/g, ' ')
        .trim();
}
function getPdfFont(timesRoman, timesBold, timesItalic, timesBoldItalic, isBoldByDefault, emphasis) {
    const isBold = isBoldByDefault || emphasis === 'bold' || emphasis === 'bold_italic';
    const isItalic = emphasis === 'italic' || emphasis === 'bold_italic';
    if (isBold && isItalic)
        return timesBoldItalic;
    if (isBold)
        return timesBold;
    if (isItalic)
        return timesItalic;
    return timesRoman;
}
//# sourceMappingURL=pdfService.js.map