import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { GravityAnalysisResult } from '../types';

/**
 * Encodes a Uint8Array to a base64 string.
 * @param bytes The Uint8Array to encode.
 * @returns The base64 encoded string.
 */
function encode(bytes: Uint8Array): string {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// Global variable for API key selection state
let hasApiKeyBeenSelected = false;

/**
 * Initializes the GoogleGenAI client, ensuring an API key is selected.
 * If no key is selected, it prompts the user to select one.
 * @returns A promise that resolves with a new GoogleGenAI instance.
 */
async function getGenAIClient(): Promise<GoogleGenAI> {
  if (!hasApiKeyBeenSelected && window.aistudio && !(await window.aistudio.hasSelectedApiKey())) {
    await window.aistudio.openSelectKey();
    hasApiKeyBeenSelected = true; // Assume success after calling openSelectKey
  } else if (window.aistudio && (await window.aistudio.hasSelectedApiKey())) {
    hasApiKeyBeenSelected = true;
  }

  // Always create a new instance to ensure the latest API key is used
  return new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
}

export async function analyzeHypothesis(
  hypothesis: string,
  evidenceChunks: string[],
  modelCapabilityNotes: string,
): Promise<GravityAnalysisResult> {
  let ai: GoogleGenAI;
  try {
    ai = await getGenAIClient();
  } catch (error: any) {
    if (error.message.includes("API key not selected")) {
      throw new Error("API key not selected. Please select an API key to proceed. Learn more about billing at ai.google.dev/gemini-api/docs/billing");
    }
    throw new Error(`Failed to initialize Gemini client: ${error.message}`);
  }

  const combinedEvidence = evidenceChunks.map((e: string) => `- ${e}`).join('\n');

  const systemInstruction = `You are an AI assistant specialized in analyzing research hypotheses, evaluating supporting evidence, identifying contradictions, and suggesting next steps. Your goal is to assess the 'gravity' of a research idea – how strongly evidence pulls it into reality – and provide actionable insights. The gravity score should be a number from 0 to 100, where 100 is extremely strong evidence for the hypothesis. Each piece of evidence (supporting or contradictory) should have a weight from 0 to 10.`;

  const userPrompt = `
  Hypothesis: ${hypothesis}

  Supporting Evidence:
  ${combinedEvidence}

  Model Capabilities/Context:
  ${modelCapabilityNotes}

  Based on the above, provide a 'gravity score' (0-100, where 100 is extremely strong), a 'drift map' of contradictory evidence or weaknesses, and a suggestion for the 'next experiment to run'. Format your response as a JSON object strictly following the provided schema:
  `;

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: "gemini-3-pro-preview", // Complex text tasks model
      contents: { parts: [{ text: userPrompt }] },
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            gravityScore: {
              type: Type.NUMBER,
              description: 'Overall gravity score for the hypothesis (0-100).'
            },
            driftMap: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  point: { type: Type.STRING, description: 'Description of the contradictory point.' },
                  severity: { type: Type.STRING, description: 'Severity of the contradiction (low, medium, high).' }
                },
                propertyOrdering: ['point', 'severity']
              },
              description: 'A list of points that contradict or weaken the hypothesis.'
            },
            nextExperiment: {
              type: Type.STRING,
              description: 'A clear suggestion for the next experiment to run to further validate or invalidate the hypothesis.'
            },
            evidenceBreakdown: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  type: { type: Type.STRING, description: 'Whether the evidence is supporting or contradictory.' },
                  content: { type: Type.STRING, description: 'The content of the evidence chunk.' },
                  weight: { type: Type.NUMBER, description: 'Strength of the evidence (0-10).' }
                },
                propertyOrdering: ['type', 'content', 'weight']
              },
              description: 'Detailed breakdown of each evidence chunk with its type and weight.'
            }
          },
          propertyOrdering: ['gravityScore', 'driftMap', 'nextExperiment', 'evidenceBreakdown']
        },
        topK: 64,
        topP: 0.95,
        temperature: 0.7,
        seed: 42,
      },
    });

    const jsonString = response.text?.trim();

    if (!jsonString) {
      throw new Error("Gemini API returned an empty response.");
    }

    const parsedResult: GravityAnalysisResult = JSON.parse(jsonString);

    // Basic validation to ensure the result matches the schema
    if (
      typeof parsedResult.gravityScore !== 'number' ||
      !Array.isArray(parsedResult.driftMap) ||
      typeof parsedResult.nextExperiment !== 'string' ||
      !Array.isArray(parsedResult.evidenceBreakdown)
    ) {
      console.error("Gemini API returned an invalid JSON structure:", parsedResult);
      throw new Error("Gemini API returned an unexpected JSON structure.");
    }

    return parsedResult;

  } catch (error: any) {
    if (error.message.includes("403") || error.message.includes("API key not valid")) {
       // If the error indicates an invalid API key, prompt the user again.
      hasApiKeyBeenSelected = false; // Reset the selection state
      throw new Error("API key might be invalid or unauthorized. Please select an API key again. Learn more about billing at ai.google.dev/gemini-api/docs/billing");
    }
    throw new Error(`Failed to analyze hypothesis: ${error.message}`);
  }
}