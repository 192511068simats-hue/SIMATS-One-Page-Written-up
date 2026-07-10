import { Request, Response } from 'express';
export declare const jobProgress: Record<string, {
    progress: number;
    step: string;
}>;
/**
 * Endpoint to retrieve progress of a specific job
 */
export declare function getProgress(req: Request, res: Response): Promise<void>;
export declare function generatePDF(req: Request, res: Response): Promise<void>;
export declare function generateDOCX(req: Request, res: Response): Promise<void>;
//# sourceMappingURL=documentController.d.ts.map