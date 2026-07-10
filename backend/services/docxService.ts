import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  ImageRun,
  AlignmentType,
  BorderStyle,
  Table,
  TableRow,
  TableCell,
  WidthType,
  TableBorders,
  VerticalAlign,
  TableLayoutType,
  HeightRule,
  LineRuleType,
} from 'docx';
import fs from 'fs';
import path from 'path';
import { DocumentData, solveLayout } from './pdfService';
import sharp from 'sharp';

export async function generateDOCXDocument(data: DocumentData): Promise<Buffer> {
  // Load logos
  const logosDir = path.join(__dirname, '..', '..', 'public', 'logos');
  let leftLogoBuffer: Buffer | null = null;
  let leftLogoType: 'png' | 'gif' | 'jpg' = 'png';
  let rightLogoBuffer: Buffer | null = null;
  let rightLogoType: 'png' | 'gif' | 'jpg' = 'png';

  try {
    const leftLogoPath = path.join(logosDir, 'saveetha-logo.png');
    const rightLogoPath = path.join(logosDir, 'simats-logo.png');

    if (fs.existsSync(leftLogoPath)) {
      leftLogoBuffer = fs.readFileSync(leftLogoPath);
      try {
        const metadata = await sharp(leftLogoBuffer).metadata();
        leftLogoType = metadata.format === 'png' ? 'png' : metadata.format === 'gif' ? 'gif' : 'jpg';
      } catch (err) {
        console.warn('Could not read left logo metadata:', err);
      }
    }
    if (fs.existsSync(rightLogoPath)) {
      rightLogoBuffer = fs.readFileSync(rightLogoPath);
      try {
        const metadata = await sharp(rightLogoBuffer).metadata();
        rightLogoType = metadata.format === 'png' ? 'png' : metadata.format === 'gif' ? 'gif' : 'jpg';
      } catch (err) {
        console.warn('Could not read right logo metadata:', err);
      }
    }
  } catch (e) {
    console.warn('Could not load logos:', e);
  }

  // Process uploaded images to get dimensions
  const processedImages: { buffer: Buffer; width: number; height: number }[] = [];
  for (const imgBuffer of data.images) {
    try {
      const metadata = await sharp(imgBuffer).metadata();
      processedImages.push({
        buffer: imgBuffer,
        width: metadata.width || 400,
        height: metadata.height || 300,
      });
    } catch {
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
  const fit = solveLayout(
    projDescText,
    modIntroText,
    modDetailText,
    studContribText,
    487.28,
    387.89
  );

  const lineSpacingTwips = Math.round(fit.lineSpacing * 20);
  const afterSpacingTwips = Math.round(fit.gapHeight * 20);
  const titleSpacingTwips = Math.round(fit.titleSpacing * 20);
  const fontSizeHalfPts = Math.round(fit.fontSize * 2);

  // === DEFINE PAGE DIMENSIONS AND MARGINS (A4, matching PDF exact margins) ===
  const PAGE_WIDTH_TWIPS = 11906;  // 210mm in twips
  const TOP_MARGIN_TWIPS = 720;     // 36pt matching TOP_MARGIN in PDF
  const BOTTOM_MARGIN_TWIPS = 600;  // 30pt matching BOTTOM_MARGIN in PDF
  const SIDE_MARGIN_TWIPS = 840;    // 42pt matching MARGIN in PDF
  const PRINTABLE_WIDTH_TWIPS = PAGE_WIDTH_TWIPS - 2 * SIDE_MARGIN_TWIPS; // 10226 twips (511.3 pt)

  // Define 6 column widths spanning exactly 10226 twips: [1704, 1704, 1705, 1705, 1704, 1704]
  const colWidths = [1704, 1704, 1705, 1705, 1704, 1704];

  // === IMAGE SCALING & CELLS ===
  const photoSubtitle = `(3 photographs - Module Photo, Individual student contribution module work in the project and presentation image)`;
  const imgCells: TableCell[] = processedImages.map((img, index) => {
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

    return new TableCell({
      children: [
        new Paragraph({
          alignment: AlignmentType.CENTER,
          keepLines: true,
          keepNext: true,
          spacing: { before: 0, after: 0, line: 2400, lineRule: LineRuleType.EXACTLY }, // exactly 120pt height for image run
          children: [
            new ImageRun({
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
      width: { size: cellWidth, type: WidthType.DXA },
      verticalAlign: VerticalAlign.CENTER,
      borders: {
        top: { style: BorderStyle.NONE },
        bottom: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
        left: index === 0
          ? { style: BorderStyle.SINGLE, size: 6, color: '000000' }
          : { style: BorderStyle.NONE },
        right: index === 2
          ? { style: BorderStyle.SINGLE, size: 6, color: '000000' }
          : { style: BorderStyle.NONE },
      },
      margins: { left: 0, right: 0, top: 160, bottom: 160 }, // 8 pt top and bottom, total 16 pt = 320 twips
    });
  });

  // === DESCRIPTIONS PARAGRAPHS ===
  const descriptionParagraphs: Paragraph[] = [
    // Project Description block
    new Paragraph({
      keepLines: true,
      keepNext: true,
      spacing: { before: 40, after: 0, line: lineSpacingTwips, lineRule: LineRuleType.EXACTLY },
      children: [
        new TextRun({
          text: 'Project Description:',
          size: fontSizeHalfPts,
          font: 'Times New Roman',
          ...getDocxStyle(true, data.textEmphasis),
        }),
      ],
    }),
    new Paragraph({
      keepLines: true,
      keepNext: true,
      spacing: { before: 0, after: afterSpacingTwips, line: lineSpacingTwips, lineRule: LineRuleType.EXACTLY },
      children: [
        new TextRun({
          text: projDescText,
          size: fontSizeHalfPts,
          font: 'Times New Roman',
          ...getDocxStyle(false, data.textEmphasis),
        }),
      ],
    }),

    // Module Header + intro sentence
    new Paragraph({
      keepLines: true,
      keepNext: true,
      spacing: { before: 40, after: 0, line: lineSpacingTwips, lineRule: LineRuleType.EXACTLY },
      children: [
        new TextRun({
          text: `${data.moduleNumber || 'Module-1'}: ${moduleTitleString.toUpperCase()}`,
          size: fontSizeHalfPts,
          font: 'Times New Roman',
          ...getDocxStyle(true, data.textEmphasis),
        }),
      ],
    }),
    new Paragraph({
      keepLines: true,
      keepNext: true,
      spacing: { before: 0, after: afterSpacingTwips, line: lineSpacingTwips, lineRule: LineRuleType.EXACTLY },
      children: [
        new TextRun({
          text: modIntroText,
          size: fontSizeHalfPts,
          font: 'Times New Roman',
          ...getDocxStyle(false, data.textEmphasis),
        }),
      ],
    }),

    // Module Description detailed block
    new Paragraph({
      keepLines: true,
      keepNext: true,
      spacing: { before: 40, after: 0, line: lineSpacingTwips, lineRule: LineRuleType.EXACTLY },
      children: [
        new TextRun({
          text: 'Module Description:',
          size: fontSizeHalfPts,
          font: 'Times New Roman',
          ...getDocxStyle(true, data.textEmphasis),
        }),
      ],
    }),
    new Paragraph({
      keepLines: true,
      keepNext: true,
      spacing: { before: 0, after: afterSpacingTwips, line: lineSpacingTwips, lineRule: LineRuleType.EXACTLY },
      children: [
        new TextRun({
          text: modDetailText,
          size: fontSizeHalfPts,
          font: 'Times New Roman',
          ...getDocxStyle(false, data.textEmphasis),
        }),
      ],
    }),

    // Student Contribution
    new Paragraph({
      keepLines: true,
      keepNext: true,
      spacing: { before: 40, after: 0, line: lineSpacingTwips, lineRule: LineRuleType.EXACTLY },
      children: [
        new TextRun({
          text: 'Student Contribution:',
          size: fontSizeHalfPts,
          font: 'Times New Roman',
          ...getDocxStyle(true, data.textEmphasis),
        }),
      ],
    }),
    new Paragraph({
      keepLines: true,
      keepNext: true,
      spacing: { before: 0, after: 0, line: lineSpacingTwips, lineRule: LineRuleType.EXACTLY },
      children: [
        new TextRun({
          text: studContribText,
          size: fontSizeHalfPts,
          font: 'Times New Roman',
          ...getDocxStyle(false, data.textEmphasis),
        }),
      ],
    }),
  ];

  // Calculate signature spacing dynamically to fit EXACTLY one A4 page without recalculations
  // Target printable height is 14800 twips (leaving 718 twips safety margin buffer at the bottom of Page 1)
  // Constant rows total height: 6231 twips (Header, Details, Title, Photos, Signatures)
  // Remaining space for descriptions and signatures spacer: 14800 - 6231 = 8569 twips
  const solvedHeightTwips = Math.round(fit.totalHeight * 20);
  const sigSpacingTwips = Math.max(100, 8569 - solvedHeightTwips);

  // === INFO TABLE (Header & Student Details - No Borders) ===
  const infoTable = new Table({
    layout: TableLayoutType.FIXED,
    width: { size: PRINTABLE_WIDTH_TWIPS, type: WidthType.DXA },
    columnWidths: colWidths,
    margins: { top: 0, bottom: 0, left: 0, right: 0 },
    borders: {
      top: { style: BorderStyle.NONE },
      bottom: { style: BorderStyle.NONE },
      left: { style: BorderStyle.NONE },
      right: { style: BorderStyle.NONE },
      insideHorizontal: { style: BorderStyle.NONE },
      insideVertical: { style: BorderStyle.NONE },
    },
    rows: [
      // 1. Header Row (58pt exact)
      new TableRow({
        height: { value: 1160, rule: HeightRule.EXACT },
        cantSplit: true,
        children: [
          // Left logo
          new TableCell({
            children: leftLogoBuffer
              ? [
                  new Paragraph({
                    alignment: AlignmentType.LEFT,
                    keepLines: true,
                    keepNext: true,
                    children: [
                      new ImageRun({
                        data: leftLogoBuffer,
                        transformation: { width: 48, height: 48 },
                        type: leftLogoType,
                      }),
                    ],
                  }),
                ]
              : [new Paragraph('')],
            width: { size: 1704, type: WidthType.DXA },
            verticalAlign: VerticalAlign.CENTER,
            borders: noBorders(),
            margins: { left: 240, right: 0, top: 0, bottom: 0 },
          }),
          // Center title
          new TableCell({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                keepLines: true,
                keepNext: true,
                spacing: { before: 0, after: 15, line: 260, lineRule: LineRuleType.EXACTLY },
                children: [
                  new TextRun({ text: 'SIMATS ENGINEERING', bold: true, size: 26, font: 'Times New Roman' }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                keepLines: true,
                keepNext: true,
                spacing: { before: 0, after: 15, line: 190, lineRule: LineRuleType.EXACTLY },
                children: [
                  new TextRun({ text: 'Saveetha Institute of Medical and Technical Sciences', size: 19, font: 'Times New Roman' }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                keepLines: true,
                keepNext: true,
                spacing: { before: 0, after: 0, line: 190, lineRule: LineRuleType.EXACTLY },
                children: [
                  new TextRun({ text: 'Chennai - 602105', size: 19, font: 'Times New Roman' }),
                ],
              }),
            ],
            columnSpan: 4,
            width: { size: 6818, type: WidthType.DXA },
            verticalAlign: VerticalAlign.CENTER,
            borders: noBorders(),
          }),
          // Right logo
          new TableCell({
            children: rightLogoBuffer
              ? [
                  new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    keepLines: true,
                    keepNext: true,
                    children: [
                      new ImageRun({
                        data: rightLogoBuffer,
                        transformation: { width: 48, height: 48 },
                        type: rightLogoType,
                      }),
                    ],
                  }),
                ]
              : [new Paragraph('')],
            width: { size: 1704, type: WidthType.DXA },
            verticalAlign: VerticalAlign.CENTER,
            borders: noBorders(),
            margins: { left: 0, right: 240, top: 0, bottom: 0 },
          }),
        ],
      }),

      // 2. Student Details Row 1
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            children: [
              new Paragraph({
                keepLines: true,
                keepNext: true,
                spacing: { before: 0, after: 0, line: 200, lineRule: LineRuleType.EXACTLY },
                children: [
                  new TextRun({ text: 'Student Name: ', bold: true, size: 20, font: 'Times New Roman' }),
                  new TextRun({ text: data.studentName, size: 20, font: 'Times New Roman', ...getDocxStyle(false, getFieldEmphasis(data.studentNameStyle, data.textEmphasis)) }),
                ],
              }),
            ],
            columnSpan: 4,
            width: { size: 6818, type: WidthType.DXA },
            borders: noBorders(),
            margins: { left: 240, right: 240, top: 40, bottom: 40 },
          }),
          new TableCell({
            children: [
              new Paragraph({
                keepLines: true,
                keepNext: true,
                spacing: { before: 0, after: 0, line: 200, lineRule: LineRuleType.EXACTLY },
                children: [
                  new TextRun({ text: 'Reg. No.: ', bold: true, size: 20, font: 'Times New Roman' }),
                  new TextRun({ text: data.registerNumber, size: 20, font: 'Times New Roman', ...getDocxStyle(false, getFieldEmphasis(data.registerNumberStyle, data.textEmphasis)) }),
                ],
              }),
            ],
            columnSpan: 2,
            width: { size: 3408, type: WidthType.DXA },
            borders: noBorders(),
            margins: { left: 240, right: 240, top: 40, bottom: 40 },
          }),
        ],
      }),

      // 3. Student Details Row 2
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            children: [
              new Paragraph({
                keepLines: true,
                keepNext: true,
                spacing: { before: 0, after: 0, line: 200, lineRule: LineRuleType.EXACTLY },
                children: [
                  new TextRun({ text: 'Course Code: ', bold: true, size: 20, font: 'Times New Roman' }),
                  new TextRun({ text: data.courseCode, size: 20, font: 'Times New Roman', ...getDocxStyle(false, getFieldEmphasis(data.courseCodeStyle, data.textEmphasis)) }),
                ],
              }),
            ],
            columnSpan: 4,
            width: { size: 6818, type: WidthType.DXA },
            borders: noBorders(),
            margins: { left: 240, right: 240, top: 40, bottom: 40 },
          }),
          new TableCell({
            children: [
              new Paragraph({
                keepLines: true,
                keepNext: true,
                spacing: { before: 0, after: 0, line: 200, lineRule: LineRuleType.EXACTLY },
                children: [
                  new TextRun({ text: 'Slot: ', bold: true, size: 20, font: 'Times New Roman' }),
                  new TextRun({ text: data.slot, size: 20, font: 'Times New Roman', ...getDocxStyle(false, getFieldEmphasis(data.slotStyle, data.textEmphasis)) }),
                ],
              }),
            ],
            columnSpan: 2,
            width: { size: 3408, type: WidthType.DXA },
            borders: noBorders(),
            margins: { left: 240, right: 240, top: 40, bottom: 40 },
          }),
        ],
      }),

      // 4. Student Details Row 3
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            children: [
              new Paragraph({
                keepLines: true,
                keepNext: true,
                spacing: { before: 0, after: 0, line: 200, lineRule: LineRuleType.EXACTLY },
                children: [
                  new TextRun({ text: 'Course Name: ', bold: true, size: 20, font: 'Times New Roman' }),
                  new TextRun({ text: data.courseName, size: 20, font: 'Times New Roman', ...getDocxStyle(false, getFieldEmphasis(data.courseNameStyle, data.textEmphasis)) }),
                ],
              }),
            ],
            columnSpan: 6,
            width: { size: PRINTABLE_WIDTH_TWIPS, type: WidthType.DXA },
            borders: noBorders(),
            margins: { left: 240, right: 240, top: 40, bottom: 40 },
          }),
        ],
      }),

      // 5. Student Details Row 4
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            children: [
              new Paragraph({
                keepLines: true,
                keepNext: true,
                spacing: { before: 0, after: 0, line: 200, lineRule: LineRuleType.EXACTLY },
                children: [
                  new TextRun({ text: 'Course Faculty: ', bold: true, size: 20, font: 'Times New Roman' }),
                  new TextRun({ text: data.facultyName, size: 20, font: 'Times New Roman', ...getDocxStyle(false, getFieldEmphasis(data.facultyNameStyle, data.textEmphasis)) }),
                ],
              }),
            ],
            columnSpan: 6,
            width: { size: PRINTABLE_WIDTH_TWIPS, type: WidthType.DXA },
            borders: noBorders(),
            margins: { left: 240, right: 240, top: 40, bottom: 40 },
          }),
        ],
      }),
    ],
  });

  // Spacer between Info Table and Content Table (5pt exact gap)
  const infoToContentSpacer = new Paragraph({
    spacing: { before: 0, after: 100, line: 120, lineRule: LineRuleType.AUTO },
    children: [],
  });

  // === CONTENT TABLE (Borders on Content Cell Enclosure) ===
  const contentTable = new Table({
    layout: TableLayoutType.FIXED,
    width: { size: PRINTABLE_WIDTH_TWIPS, type: WidthType.DXA },
    columnWidths: colWidths,
    margins: { top: 0, bottom: 0, left: 0, right: 0 },
    borders: {
      top: { style: BorderStyle.NONE },
      bottom: { style: BorderStyle.NONE },
      left: { style: BorderStyle.NONE },
      right: { style: BorderStyle.NONE },
      insideHorizontal: { style: BorderStyle.NONE },
      insideVertical: { style: BorderStyle.NONE },
    },
    rows: [
      // 1. Project Title Row
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            children: [
              new Paragraph({
                keepLines: true,
                keepNext: true,
                spacing: { before: 0, after: 0, line: 200, lineRule: LineRuleType.EXACTLY },
                children: [
                  new TextRun({ text: 'Project Title: ', bold: true, size: 20, font: 'Times New Roman' }),
                  new TextRun({
                    text: data.projectTitle.toUpperCase(),
                    size: 20,
                    font: 'Times New Roman',
                    ...getDocxStyle(true, data.textEmphasis),
                  }),
                ],
              }),
            ],
            columnSpan: 6,
            width: { size: PRINTABLE_WIDTH_TWIPS, type: WidthType.DXA },
            margins: { left: 240, right: 240, top: 80, bottom: 80 }, // 4 pt top and bottom, total 160 twips
            verticalAlign: VerticalAlign.CENTER,
            borders: {
              top: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
              bottom: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
              left: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
              right: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
            },
          }),
        ],
      }),

      // 2. Photographs Header Row (16pt height)
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            children: [
              new Paragraph({
                keepLines: true,
                keepNext: true,
                spacing: { before: 0, after: 0, line: 170, lineRule: LineRuleType.EXACTLY },
                children: [
                  new TextRun({ text: 'Module Photographs: ', bold: true, size: 17, font: 'Times New Roman' }),
                  new TextRun({ text: photoSubtitle, size: 17, font: 'Times New Roman' }),
                ],
              }),
            ],
            columnSpan: 6,
            width: { size: PRINTABLE_WIDTH_TWIPS, type: WidthType.DXA },
            margins: { left: 240, right: 240, top: 40, bottom: 40 }, // 2 pt top and bottom, total 80 twips
            verticalAlign: VerticalAlign.CENTER,
            borders: {
              top: { style: BorderStyle.NONE },
              bottom: { style: BorderStyle.NONE },
              left: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
              right: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
            },
          }),
        ],
      }),

      // 3. Image Row (146pt height)
      new TableRow({
        cantSplit: true,
        children: imgCells,
      }),

      // 4. Descriptions Row (Dynamic AUTO Height)
      new TableRow({
        cantSplit: true,
        children: [
          new TableCell({
            children: descriptionParagraphs,
            columnSpan: 6,
            width: { size: PRINTABLE_WIDTH_TWIPS, type: WidthType.DXA },
            margins: {
              top: 100,    // 5pt padding top
              bottom: 100, // 5pt padding bottom
              left: 240,   // 12pt padding left
              right: 240,  // 12pt padding right
            },
            borders: {
              top: { style: BorderStyle.NONE },
              bottom: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
              left: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
              right: { style: BorderStyle.SINGLE, size: 6, color: '000000' },
            },
          }),
        ],
      }),
    ],
  });

  // Dynamic spacer pushing signatures to the bottom of Page 1 (No blank spacer rows inside tables)
  const signaturesSpacer = new Paragraph({
    spacing: { before: sigSpacingTwips, after: 0, line: 240, lineRule: LineRuleType.AUTO },
    children: [],
  });

  // === SIGNATURES TABLE (No Borders) ===
  const signaturesTable = new Table({
    layout: TableLayoutType.FIXED,
    width: { size: PRINTABLE_WIDTH_TWIPS, type: WidthType.DXA },
    columnWidths: colWidths,
    margins: { top: 0, bottom: 0, left: 0, right: 0 },
    borders: {
      top: { style: BorderStyle.NONE },
      bottom: { style: BorderStyle.NONE },
      left: { style: BorderStyle.NONE },
      right: { style: BorderStyle.NONE },
      insideHorizontal: { style: BorderStyle.NONE },
      insideVertical: { style: BorderStyle.NONE },
    },
    rows: [
      new TableRow({
        cantSplit: true,
        children: [
          // Student Signature
          new TableCell({
            children: [
              new Paragraph({
                keepLines: true,
                keepNext: true,
                spacing: { before: 0, after: 0, line: 200, lineRule: LineRuleType.EXACTLY },
                children: [
                  new TextRun({ text: 'Student Signature', bold: true, size: 20, font: 'Times New Roman' }),
                ],
              }),
            ],
            columnSpan: 3,
            width: { size: 5113, type: WidthType.DXA },
            borders: noBorders(),
            margins: { left: 240, right: 240, top: 60, bottom: 60 }, // 3 pt top/bottom, total 120 twips
          }),
          // Guide Signature
          new TableCell({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                keepLines: true,
                keepNext: true,
                spacing: { before: 0, after: 0, line: 200, lineRule: LineRuleType.EXACTLY },
                children: [
                  new TextRun({ text: 'Guide Signature', bold: true, size: 20, font: 'Times New Roman' }),
                ],
              }),
            ],
            columnSpan: 3,
            width: { size: 5113, type: WidthType.DXA },
            borders: noBorders(),
            margins: { left: 240, right: 240, top: 60, bottom: 60 },
          }),
        ],
      }),
    ],
  });

  // Trailing tiny 1-twip paragraph to absorb Word's trailing empty paragraph post-table
  const trailingTinyParagraph = new Paragraph({
    spacing: { before: 0, after: 0, line: 1, lineRule: LineRuleType.EXACTLY },
    children: [
      new TextRun({
        text: '',
        size: 1,
      }),
    ],
  });

  // === BUILD DOCUMENT ===
  const doc = new Document({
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

  const buffer = await Packer.toBuffer(doc);
  return Buffer.from(buffer);
}

function noBorders() {
  return {
    top: { style: BorderStyle.NONE },
    bottom: { style: BorderStyle.NONE },
    left: { style: BorderStyle.NONE },
    right: { style: BorderStyle.NONE },
  };
}

function allSolidBorders() {
  return {
    top: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
    bottom: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
    left: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
    right: { style: BorderStyle.SINGLE, size: 4, color: '000000' },
  };
}

function splitModuleDescription(desc: string): { firstSentence: string; remainingText: string } {
  const match = desc.match(/^.*?[.!?](\s|$)/);
  if (match) {
    const firstSentence = match[0].trim();
    const remainingText = desc.substring(match[0].length).trim();
    return { firstSentence, remainingText: remainingText || firstSentence };
  }
  return { firstSentence: desc, remainingText: desc };
}

function getDocxStyle(isBoldByDefault: boolean, emphasis?: string): { bold: boolean; italic: boolean } {
  const isBold = isBoldByDefault || emphasis === 'bold' || emphasis === 'bold_italic';
  const isItalic = emphasis === 'italic' || emphasis === 'bold_italic';
  return { bold: isBold, italic: isItalic };
}

function getFieldEmphasis(fieldStyle: string | undefined, globalStyle: string | undefined): string {
  if (fieldStyle && fieldStyle !== 'normal') {
    return fieldStyle;
  }
  return globalStyle || 'normal';
}
