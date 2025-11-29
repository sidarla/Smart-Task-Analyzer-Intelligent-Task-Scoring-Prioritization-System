import { GoogleGenAI } from "@google/genai";
import { ScoredTask } from "../types";

// NOTE: In a production app, never expose keys on the client. 
// This is for the demo context as per instructions to use process.env.API_KEY.
const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found. Please set REACT_APP_API_KEY or VITE_API_KEY in your environment.");
  }
  return new GoogleGenAI({ apiKey });
};

export const getAIProductivityCoaching = async (
  topTasks: ScoredTask[]
): Promise<string> => {
  try {
    const ai = getClient();
    
    // Prepare a simplified view of the tasks for the AI
    const taskSummary = topTasks.slice(0, 5).map(t => ({
      title: t.title,
      due_in_days: t.daysRemaining,
      importance: t.importance,
      est_hours: t.estimated_hours,
      reason: t.explanation
    }));

    const prompt = `
      You are an elite productivity coach. I have run my tasks through a prioritization algorithm.
      Here are my top 5 priority tasks for today:
      ${JSON.stringify(taskSummary, null, 2)}

      Please provide a "Daily Battle Plan".
      1. Analyze if this mix is realistic.
      2. Give me a specific strategy to tackle the first 2 tasks.
      3. Provide one motivational quote relevant to the nature of these tasks.
      
      Keep the response concise, formatted with Markdown, and under 200 words.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "Could not generate advice at this time.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "The AI Coach is currently offline. Please check your API Key configuration.";
  }
};