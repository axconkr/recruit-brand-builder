
import { GoogleGenAI } from "@google/genai";

export const refineTextWithAI = async (text: string, context: string): Promise<string> => {
  if (!text || text.length < 5) return text;

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `사용자가 작성한 다음 텍스트를 채용 브랜드 사이트에 적합하도록 더 전문적이고 매력적으로 다듬어주세요.
      
      컨텍스트: ${context}
      원본 텍스트: ${text}
      
      요구사항:
      1. 한국어로 답변하세요.
      2. 문체는 정중하면서도 현대적인 테크 기업 느낌으로 해주세요.
      3. 너무 길지 않게 핵심만 전달하세요.
      4. 다듬어진 문장만 출력하세요.`,
    });

    return response.text?.trim() || text;
  } catch (error) {
    console.error("AI Refinement Error:", error);
    return text;
  }
};
