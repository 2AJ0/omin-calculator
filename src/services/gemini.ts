import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function recognizeEquationFromImage(base64Image: string): Promise<string> {
  const model = "gemini-3-flash-preview";
  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        parts: [
          { text: "Extract the mathematical equation from this image. Return ONLY the equation in a format compatible with mathjs or standard mathematical notation. No extra text." },
          { inlineData: { mimeType: "image/jpeg", data: base64Image } }
        ]
      }
    ]
  });
  return response.text?.trim() || "";
}

export async function getStepByStepSolution(equation: string, operation: string): Promise<string> {
  const model = "gemini-3-flash-preview";
  const response = await ai.models.generateContent({
    model,
    contents: `Explain step-by-step how to solve this: ${operation} of ${equation}. Use clear formatting and mathematical notation.`
  });
  return response.text || "Could not generate solution.";
}

export async function analyzeCircuit(circuitDescription: string, query: string): Promise<string> {
  const model = "gemini-3.1-pro-preview";
  const prompt = `You are a circuit analysis expert. I have drawn a circuit with the following components:
${circuitDescription}

The user wants to know: ${query}

Please provide a concise calculation and explanation. If the circuit is incomplete (e.g., no closed loop), explain that. Use standard circuit analysis techniques (Ohm's Law, Kirchhoff's Laws, etc.).`;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
  });
  return response.text || "No response from AI.";
}

export async function generateStudyPlan(historyData: string): Promise<string> {
  const model = "gemini-3.1-pro-preview";
  const prompt = `You are an academic coach. Based on the following student session history (scanned questions, circuit designs, solved papers), identify their potential weak spots and create a personalized study plan.
  
History Data:
${historyData}

The study plan should be structured, encouraging, and include:
1. Identified Weak Spots
2. Recommended Topics to Review
3. Practical Exercises suggestions
4. A daily/weekly schedule if applicable.`;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
  });
  return response.text || "Could not generate study plan.";
}

export async function extractFormulasFromHistory(historyData: string): Promise<string> {
  const model = "gemini-3-flash-preview";
  const prompt = `Extract all mathematical and engineering formulas from the following student session history. 
Organize them by category (e.g., Algebra, Calculus, Circuits).
Provide a brief explanation for each formula.

History Data:
${historyData}`;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
  });
  return response.text || "No formulas found.";
}
