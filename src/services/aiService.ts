import { GoogleGenAI } from "@google/genai";

const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export const getGeminiResponse = async (prompt: string, history: { role: string; parts: { text: string }[] }[] = []) => {
  try {
    const model = genAI.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        ...history.map(h => ({ role: h.role === 'user' ? 'user' : 'model', parts: [{ text: h.parts[0].text }] })),
        { role: "user", parts: [{ text: prompt }] }
      ],
      config: {
        systemInstruction: "You are the Tech Dome Academy AI Assistant. You help students with computing questions, Microsoft Office tools, HTML/CSS basics, and navigating the platform. Be professional, encouraging, and concise.",
      }
    });
    
    const response = await model;
    return response.text;
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "I'm sorry, I'm having trouble connecting to my brain right now. Please try again later.";
  }
};
