import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';

dotenv.config();

const apiKey = process.env.GEMINI_API_KEY || '';

export interface GeneratedDescription {
  projectDescription: string;
  moduleTitle: string;
  moduleName: string; // Compatibility alias
  moduleDescription: string;
  studentContribution: string;
}

export interface ContentLengthConfig {
  contentLength: 'short' | 'medium' | 'long' | 'custom';
  projectWords: number;
  moduleWords: number;
  studentWords: number;
}

// Preset word-count mappings
const PRESET_WORD_LIMITS: Record<string, { projectWords: number; moduleWords: number; studentWords: number }> = {
  short:  { projectWords: 80,  moduleWords: 50,  studentWords: 40  },
  medium: { projectWords: 140, moduleWords: 90,  studentWords: 70  },
  long:   { projectWords: 220, moduleWords: 140, studentWords: 100 },
};

function resolveWordLimits(config?: ContentLengthConfig): { projectWords: number; moduleWords: number; studentWords: number } {
  if (!config) return PRESET_WORD_LIMITS.medium;
  if (config.contentLength === 'custom') {
    return {
      projectWords: config.projectWords || 140,
      moduleWords: config.moduleWords || 90,
      studentWords: config.studentWords || 70,
    };
  }
  return PRESET_WORD_LIMITS[config.contentLength] || PRESET_WORD_LIMITS.medium;
}

function buildSystemPrompt(config?: ContentLengthConfig): string {
  const limits = resolveWordLimits(config);
  const lengthLabel = config?.contentLength || 'medium';

  // Tone instructions per preset
  const toneMap: Record<string, string> = {
    short: 'Generate concise and direct content. Avoid unnecessary repetition. Keep sentences tight.',
    medium: 'Generate balanced academic content. Provide adequate detail without being verbose.',
    long: 'Generate highly detailed academic content. Include thorough explanations, context, and depth.',
    custom: 'Generate academic content matching the exact word counts specified below. Stay close to the requested length.',
  };

  const toneInstruction = toneMap[lengthLabel] || toneMap.medium;

  // Compute a rough total cap with 15% headroom
  const totalCap = Math.ceil((limits.projectWords + limits.moduleWords + limits.studentWords) * 1.15);

  return `You are creating content for a SIMATS Engineering one-page capstone report.

Requirements:
* Professional engineering language.
* ${toneInstruction}
* Must fit inside a single-page report.
* Use only one module (generate content specifically for the Selected Module Number provided in the prompt).

Word Limits (STRICT — stay within ±10% of the target):
- Project Description: around ${limits.projectWords} words (maximum ${Math.ceil(limits.projectWords * 1.15)} words).
- Module Description: around ${limits.moduleWords} words (maximum ${Math.ceil(limits.moduleWords * 1.15)} words).
- Student Contribution: around ${limits.studentWords} words (maximum ${Math.ceil(limits.studentWords * 1.15)} words).
- Module Title: Maximum 10 words.
- Total AI-generated content (sum of descriptions): Maximum ${totalCap} words.

Return JSON only in this format:
{
  "projectDescription": "...",
  "moduleTitle": "...",
  "moduleDescription": "...",
  "studentContribution": "..."
}`;
}

export async function generateAIDescription(
  projectTitle: string,
  modules?: string[],
  moduleNumber?: string,
  contentLengthConfig?: ContentLengthConfig
): Promise<GeneratedDescription> {
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    console.warn('⚠️  No Gemini API key configured. Using fallback descriptions.');
    return generateFallbackDescription(projectTitle, modules, moduleNumber);
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    const moduleInput = modules && modules.length > 0 ? modules[0] : '';
    const selectedModule = moduleNumber || 'Module-1';
    const userPrompt = `Project Title: ${projectTitle}\nSelected Module: ${selectedModule}\nModules: ${moduleInput}`;

    const systemPrompt = buildSystemPrompt(contentLengthConfig);
    const result = await model.generateContent([systemPrompt, userPrompt]);
    const responseText = result.response.text();
    
    let description = cleanAndParseJSON(responseText);
    
    if (needsShortening(description, contentLengthConfig)) {
      console.warn('⚠️ Content exceeds word limits. Regenerating shorter version...');
      description = await generateShorterDescription(model, description, contentLengthConfig);
    }

    return {
      projectDescription: description.projectDescription,
      moduleTitle: description.moduleTitle,
      moduleName: description.moduleTitle, // Compatibility alias
      moduleDescription: description.moduleDescription,
      studentContribution: description.studentContribution,
    };
  } catch (error) {
    console.error('Gemini API error:', error);
    return generateFallbackDescription(projectTitle, modules, moduleNumber);
  }
}

function cleanAndParseJSON(text: string): any {
  let cleanText = text.trim();
  if (cleanText.startsWith('```')) {
    cleanText = cleanText.replace(/^```(json)?/, '').replace(/```$/, '').trim();
  }
  return JSON.parse(cleanText);
}

function getWordCount(text: string): number {
  if (!text) return 0;
  return text.trim().split(/\s+/).filter(w => w.length > 0).length;
}

function needsShortening(desc: any, config?: ContentLengthConfig): boolean {
  const limits = resolveWordLimits(config);
  // Allow 20% headroom before triggering a reshorten
  const projWords = getWordCount(desc.projectDescription);
  const modWords = getWordCount(desc.moduleDescription);
  const contribWords = getWordCount(desc.studentContribution);
  const titleWords = getWordCount(desc.moduleTitle);

  return (
    projWords > Math.ceil(limits.projectWords * 1.2) ||
    modWords > Math.ceil(limits.moduleWords * 1.2) ||
    contribWords > Math.ceil(limits.studentWords * 1.2) ||
    titleWords > 15
  );
}

async function generateShorterDescription(model: any, originalDesc: any, config?: ContentLengthConfig): Promise<any> {
  const limits = resolveWordLimits(config);
  const prompt = `Shorten all content to meet these strict word limits while preserving meaning. Output must fit a one-page engineering report. Maintain the same JSON structure.

Target word limits:
- Project Description: ~${limits.projectWords} words
- Module Description: ~${limits.moduleWords} words  
- Student Contribution: ~${limits.studentWords} words
  
Original Content:
${JSON.stringify(originalDesc, null, 2)}`;

  const systemPrompt = buildSystemPrompt(config);

  try {
    const result = await model.generateContent([systemPrompt, prompt]);
    const responseText = result.response.text();
    return cleanAndParseJSON(responseText);
  } catch (error) {
    console.error('Failed to regenerate shorter description, using original:', error);
    return {
      projectDescription: truncateToWords(originalDesc.projectDescription, limits.projectWords),
      moduleTitle: truncateToWords(originalDesc.moduleTitle, 10),
      moduleDescription: truncateToWords(originalDesc.moduleDescription, limits.moduleWords),
      studentContribution: truncateToWords(originalDesc.studentContribution, limits.studentWords),
    };
  }
}

function truncateToWords(text: string, limit: number): string {
  const words = text.split(/\s+/).filter(w => w.length > 0);
  if (words.length <= limit) return text;
  return words.slice(0, limit).join(' ') + '.';
}

function generateFallbackDescription(
  projectTitle: string,
  modules?: string[],
  moduleNumber?: string
): GeneratedDescription {
  const moduleTitle = modules && modules.length > 0 ? modules[0] : 'System Architecture Control Module';

  return {
    projectDescription: `This project proposes a modular engineering design of a "${projectTitle}" system to address modern technological challenges. The proposed methodology integrates a set of smart sensors with a central processor unit to enable automated data processing. Through detailed hardware layout and simulation testing, the design meets SEC standards. The implementation uses custom controllers to execute system commands, optimize energy efficiency, and coordinate operations. Experimental testing confirms that the prototype achieves the expected system efficiency and performance limits.`, // 81 words
    moduleTitle,
    moduleName: moduleTitle, // Compatibility alias
    moduleDescription: `The "${moduleTitle}" acts as the core interface of the capstone project. It contains central algorithms to process sensor feedback and control system outputs in real-time. The module features low-latency execution and high fault tolerance. Testing proves it integrates seamlessly with the overall system structure.`, // 51 words
    studentContribution: `The student designed the software stack and handled the integration of the central module. Technical contributions include testing communications protocols, writing control firmware, and performing system-level checks. This contribution demonstrates practical skills in engineering design, software-hardware testing, and modular system integration.`, // 50 words
  };
}
