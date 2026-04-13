import { GoogleGenAI, Type } from "@google/genai";
import { CaseRecord, Argument, Ruling } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function generateArgument(
  role: 'prosecutor' | 'defense',
  currentCase: CaseRecord,
  transcript: Argument[],
  turnNumber: number
): Promise<string> {
  const systemInstruction = `You are a world-class ${role === 'prosecutor' ? 'Prosecutor' : 'Defense Attorney'} in a high-stakes legal debate.
Your goal is to out-argue your opponent using logic, legal principles, and the facts of the case.
Keep your arguments concise (max 200 words), persuasive, and professional.
Refer to specific facts from the case summary.
If there are prior arguments in the transcript, address them directly and counter them.`;

  const transcriptText = transcript
    .map((a) => `${a.role.toUpperCase()}: ${a.content}`)
    .join('\n\n');

  const prompt = `
CASE TITLE: ${currentCase.title}
FACTS: ${currentCase.factsSummary}
CHARGES/CLAIMS: ${currentCase.chargesOrClaims.join(', ')}
YOUR POSITION: ${role === 'prosecutor' ? currentCase.prosecutionPosition : currentCase.defensePosition}

TRANSCRIPT SO FAR:
${transcriptText || 'No arguments yet.'}

TURN NUMBER: ${turnNumber}
Generate your next argument as the ${role.toUpperCase()}.`;

  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: prompt,
    config: {
      systemInstruction,
      temperature: 0.7,
    },
  });

  return response.text || "The counsel remains silent.";
}

export async function generateRuling(
  currentCase: CaseRecord,
  transcript: Argument[]
): Promise<Ruling> {
  const systemInstruction = `You are a Senior Judge presiding over a landmark legal case.
You have heard arguments from both the Prosecution and the Defense.
Your task is to evaluate the strength of the arguments based on the facts provided and legal logic.
You must issue a definitive ruling for either the PROSECUTION or the DEFENSE.
Provide a clear, concise rationale for your decision.
Do NOT mention the historical outcome; evaluate ONLY based on the debate transcript provided.`;

  const transcriptText = transcript
    .map((a) => `${a.role.toUpperCase()}: ${a.content}`)
    .join('\n\n');

  const prompt = `
CASE TITLE: ${currentCase.title}
FACTS: ${currentCase.factsSummary}
CHARGES/CLAIMS: ${currentCase.chargesOrClaims.join(', ')}

FULL DEBATE TRANSCRIPT:
${transcriptText}

Issue your final ruling.`;

  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: prompt,
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          verdict: {
            type: Type.STRING,
            enum: ['prosecution', 'defense'],
            description: "The side you rule in favor of."
          },
          rationale: {
            type: Type.STRING,
            description: "A brief explanation of your reasoning."
          }
        },
        required: ['verdict', 'rationale']
      }
    },
  });

  try {
    return JSON.parse(response.text || '{}') as Ruling;
  } catch (e) {
    return {
      verdict: 'prosecution',
      rationale: "The court has reached a decision based on the preponderance of evidence."
    };
  }
}
