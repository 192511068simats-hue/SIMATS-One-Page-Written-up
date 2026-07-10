export interface GeneratedDescription {
    projectDescription: string;
    moduleTitle: string;
    moduleName: string;
    moduleDescription: string;
    studentContribution: string;
}
export interface ContentLengthConfig {
    contentLength: 'short' | 'medium' | 'long' | 'custom';
    projectWords: number;
    moduleWords: number;
    studentWords: number;
}
export declare function generateAIDescription(projectTitle: string, modules?: string[], moduleNumber?: string, contentLengthConfig?: ContentLengthConfig): Promise<GeneratedDescription>;
//# sourceMappingURL=geminiService.d.ts.map