import { PDFFont } from 'pdf-lib';
import { GeneratedDescription } from './geminiService';
export interface DocumentData {
    studentName: string;
    registerNumber: string;
    courseCode: string;
    slot: string;
    courseName: string;
    facultyName: string;
    projectTitle: string;
    moduleNumber?: string;
    moduleNamesList?: string[];
    descriptions: GeneratedDescription;
    images: Buffer[];
    textEmphasis?: string;
    studentNameStyle?: string;
    registerNumberStyle?: string;
    courseCodeStyle?: string;
    slotStyle?: string;
    courseNameStyle?: string;
    facultyNameStyle?: string;
}
export interface PdfFonts {
    roman: PDFFont;
    bold: PDFFont;
    italic: PDFFont;
    boldItalic: PDFFont;
}
export declare function generatePDFDocument(data: DocumentData): Promise<Uint8Array>;
export declare const TIMES_ROMAN_WIDTHS: Record<string, number>;
export declare function getTextWidth(text: string, fontSize: number): number;
export declare function wrapText(text: string, fontSize: number, maxWidth: number): string[];
export interface FitParams {
    fontSize: number;
    lineSpacing: number;
    titleSpacing: number;
    gapHeight: number;
    projectDescLines: string[];
    moduleIntroLines: string[];
    moduleDetailLines: string[];
    studentContribLines: string[];
    totalHeight: number;
}
export declare function solveLayout(projectDescription: string, moduleIntro: string, moduleDetails: string, studentContribution: string, maxWidth: number, maxHeight: number): FitParams;
export declare function getPdfFont(timesRoman: PDFFont, timesBold: PDFFont, timesItalic: PDFFont, timesBoldItalic: PDFFont, isBoldByDefault: boolean, emphasis?: string): PDFFont;
//# sourceMappingURL=pdfService.d.ts.map