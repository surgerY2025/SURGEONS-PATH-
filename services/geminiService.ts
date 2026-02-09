
import { GoogleGenAI, Type } from "@google/genai";
import { Flashcard, ExamQuestion } from "../types";

const SURGICAL_RESOURCES_PROMPT = `
Use the following resources for accuracy and rationales:
- Trauma ATLS protocols (Non-negotiable for trauma)
- Oncology: NCCN guidelines (Breast, Colon), Bethesda system (Thyroid)
- Rush University Review of Surgery
- The ABSITE Review (Fiser)
- PreTest Surgery
- Cameron’s Current Surgical Therapy
- Schwartz’s Principles of Surgery
`;

const QUESTION_ORDER_PROMPT = `
Questions must be:
- 50% Second-Order (Diagnosis/Pathophysiology): Focus on identifying the condition from a clinical vignette.
- 50% Third-Order (Management): Focus on the next best step, surgical approach, or complication management.
`;

export const generateSurgicalFlashcards = async (topic: string): Promise<Flashcard[]> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Generate exactly 25 high-yield surgical flashcards for a surgery resident on: ${topic}. 
    ${SURGICAL_RESOURCES_PROMPT}
    ${QUESTION_ORDER_PROMPT}
    Include the specific source reference in the answer rationale.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            question: { type: Type.STRING },
            answer: { type: Type.STRING },
            category: { type: Type.STRING },
            difficulty: { type: Type.STRING },
            nextReviewDate: { type: Type.STRING }
          },
          required: ["id", "question", "answer", "category", "difficulty", "nextReviewDate"]
        }
      }
    }
  });

  try {
    const text = response.text?.trim() || "[]";
    return JSON.parse(text);
  } catch (e) {
    console.error("Failed to parse AI flashcards", e);
    return [];
  }
};

export const parsePdfExam = async (base64Pdf: string): Promise<ExamQuestion[]> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: "application/pdf",
            data: base64Pdf
          }
        },
        {
          text: `You are a surgical board evaluator. Carefully scan the ENTIRE provided PDF. Extract EVERY multiple choice question. 
          For each:
          1. Identify the correct answer. 
          IMPORTANT: The "correctAnswer" property MUST be the EXACT text string of the correct option as extracted in the "options" array. Do NOT return a letter (like 'A' or 'B').
          2. Provide a rationale using the following hierarchy of sources: ${SURGICAL_RESOURCES_PROMPT}.
          3. If the document is missing rationales, generate them based on these standards.
          Return the full list as a JSON array.`
        }
      ]
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            correctAnswer: { type: Type.STRING },
            explanation: { type: Type.STRING }
          },
          required: ["question", "options", "correctAnswer", "explanation"]
        }
      }
    }
  });

  try {
    const text = response.text?.trim() || "[]";
    return JSON.parse(text);
  } catch (e) {
    console.error("Failed to parse PDF exam questions", e);
    throw new Error("Analysis failed. Ensure the PDF contains text questions.");
  }
};

export const generatePracticeTest = async (topic: string): Promise<ExamQuestion[]> => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Generate a 50-question clinical simulation for: ${topic}. 
      ${SURGICAL_RESOURCES_PROMPT}
      ${QUESTION_ORDER_PROMPT}
      IMPORTANT: The "correctAnswer" property MUST be the EXACT text string of the correct option as provided in the "options" array.
      For every rationale, you MUST include a 'Source:' line citing one of the authorized textbooks or guidelines mentioned above.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              options: { type: Type.ARRAY, items: { type: Type.STRING } },
              correctAnswer: { type: Type.STRING },
              explanation: { type: Type.STRING }
            },
            required: ["question", "options", "correctAnswer", "explanation"]
          }
        }
      }
    });
    
    try {
      const text = response.text?.trim() || "[]";
      return JSON.parse(text);
    } catch (e) {
      console.error("Failed to parse AI practice test", e);
      return [];
    }
};

export const analyzeTestPerformance = async (topic: string, results: { question: string, correct: boolean, explanation: string }[]): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const failedQuestions = results.filter(r => !r.correct).map(r => `Question: ${r.question}\nRationale: ${r.explanation}`).join('\n\n');
  
  const prompt = `As a surgical residency program director, analyze these practice test results for the topic "${topic}". 
  The student missed several questions. 
  Results Summary: ${results.filter(r => r.correct).length}/${results.length} correct.
  
  Details of missed concepts:
  ${failedQuestions}
  
  Please provide:
  1. A summary of specific clinical weaknesses identified (e.g., 'Difficulty with TNM staging' or 'Management of secondary survey in ATLS').
  2. A recommended study path citing chapters from Schwartz or Cameron.
  3. Suggestions for specific sub-categories from the ABSITE curriculum they should focus on next.`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: prompt,
    config: { thinkingConfig: { thinkingBudget: 1000 } }
  });
  
  return response.text || "Continue reviewing the core surgical curriculum.";
};

export const getStudyAdvice = async (weakTopics: string[]): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const response = await ai.models.generateContent({
    model: "gemini-3-pro-preview",
    contents: `As a surgical board expert, provide study advice for a surgery resident struggling with: ${weakTopics.join(", ")}. Reference Schwartz or Cameron where applicable.`,
    config: {
      thinkingConfig: { thinkingBudget: 2000 }
    }
  });
  return response.text || "Keep studying hard, doctor!";
};
