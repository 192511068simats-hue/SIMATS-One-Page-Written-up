import { Request, Response } from 'express';
import { generateAIDescription } from '../services/geminiService';

export async function generateDescription(req: Request, res: Response): Promise<void> {
  try {
    const { projectTitle, modules, moduleNames, moduleNumber, contentLengthConfig } = req.body;

    if (!projectTitle) {
      res.status(400).json({ error: 'Project title is required' });
      return;
    }

    // Parse module names from either modules (array) or moduleNames (legacy string/array)
    let parsedModules: string[] = [];

    if (Array.isArray(modules)) {
      parsedModules = modules.map((m: any) => String(m).trim()).filter((m: string) => m.length > 0);
    } else if (moduleNames) {
      if (typeof moduleNames === 'string') {
        parsedModules = moduleNames.split('\n').map((m: string) => m.trim()).filter((m: string) => m.length > 0);
      } else if (Array.isArray(moduleNames)) {
        parsedModules = moduleNames.map((m: any) => String(m).trim()).filter((m: string) => m.length > 0);
      }
    }

    const description = await generateAIDescription(projectTitle, parsedModules, moduleNumber, contentLengthConfig);

    // Return the flat JSON structure directly as requested
    res.json({
      projectDescription: description.projectDescription,
      moduleTitle: description.moduleTitle,
      moduleDescription: description.moduleDescription,
      studentContribution: description.studentContribution
    });
  } catch (error) {
    console.error('Description generation error:', error);
    res.status(500).json({ error: 'Failed to generate description' });
  }
}

