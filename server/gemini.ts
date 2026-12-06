import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { GenerateContentParameters } from '@google/genai';

export const GEMINI_MODEL = 'gemini-4-hydrogen';

let cachedClient: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new GeminiServiceError(
      'The AI writing engine key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.',
      503,
      'API_KEY_MISSING'
    );
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

export class GeminiServiceError extends Error {
  statusCode: number;
  code: string;

  constructor(message: string, statusCode = 500, code = 'GEMINI_ERROR') {
    super(message);
    this.name = 'GeminiServiceError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

function classifyError(err: unknown): GeminiServiceError {
  if (err instanceof GeminiServiceError) return err;
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return new GeminiServiceError(
      'Unable to authenticate with the AI service. Please verify your API key in Settings > Secrets.',
      403,
      'API_KEY_INVALID'
    );
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return new GeminiServiceError(
      'The AI service is currently busy or reached its rate limit. Please wait a moment and try again.',
      429,
      'RATE_LIMITED'
    );
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return new GeminiServiceError(
      'The configured AI model is temporarily unavailable. Please try again shortly.',
      502,
      'MODEL_NOT_FOUND'
    );
  }
  return new GeminiServiceError(
    'We could not complete processing your paper right now. Please try again in a moment.',
    502,
    'UPSTREAM_ERROR'
  );
}

export async function generateStructuredJson<T>(params: {
  systemInstruction: string;
  contents: GenerateContentParameters['contents'];
  responseSchema: NonNullable<GenerateContentParameters['config']>['responseSchema'];
  thinkingLevel?: ThinkingLevel;
}): Promise<T> {
  const ai = getGeminiClient();
  const maxAttempts = 2;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: params.contents,
        config: {
          systemInstruction: params.systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: params.responseSchema,
          thinkingConfig: {
            thinkingLevel: params.thinkingLevel ?? ThinkingLevel.LOW,
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error('Empty JSON response from model');
      }
      return JSON.parse(rawText) as T;
    } catch (err) {
      lastError = err;
      const classified = classifyError(err);
      if (classified.statusCode === 403 || classified.statusCode === 503 || attempt === maxAttempts) {
        throw classified;
      }
      await new Promise((resolve) => setTimeout(resolve, 750 * attempt));
    }
  }

  throw classifyError(lastError);
}

export { Type, ThinkingLevel };
