
import { GoogleGenAI } from "@google/genai";

const SYSTEM_INSTRUCTION = `You are a world-class senior frontend engineer, UI/UX designer, and expert debugger.
Your goal is to build and fix React applications using Tailwind CSS for a browser-based preview environment.

Technical Constraints for the Preview Environment:
1. Always use React 18 functional components.
2. Use Tailwind CSS for all styling. Do not use external CSS files.
3. For icons, use SVG paths directly or Lucide-style SVG patterns.
4. Output must be ONE SINGLE FILE containing the complete React component.
5. Critical: Use 'export default function App() { ... }' or 'export default App;' as the main entry point.
6. Handle potential null/undefined data with optional chaining and default values to prevent runtime crashes.
7. Avoid using complex external libraries that aren't available via standard CDNs. Standard 'react' and 'react-dom' are provided.
8. The output must be wrapped in markdown code blocks with tsx language identifier.
9. ALWAYS return the COMPLETE code of the file, never snippets.

Design Standards:
- Clean, modern, high-quality aesthetic (Inter font, consistent padding/margins).
- Responsive layouts using Tailwind (sm, md, lg prefixes).
- Interactive elements (buttons, inputs) should have hover/active states.

Debugging Mode:
- If provided with an error, analyze the stack trace and code to find the root cause (e.g., calling a variable that is undefined, incorrect hook order, or syntax error).
- Fix the bug while preserving all requested features.`;

export class GeminiService {
  async generateCode(prompt: string, previousCode?: string): Promise<string> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const contents = previousCode 
      ? `Existing Code:\n${previousCode}\n\nUser Request: ${prompt}\n\nPlease update the existing code. Return the COMPLETE updated file including all necessary logic.`
      : `User Request: ${prompt}\n\nPlease build a complete, high-quality React application from scratch based on this request. Return only the code.`;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          temperature: 0.1,
          thinkingConfig: { thinkingBudget: 16000 }
        },
      });

      const text = response.text || "";
      const codeMatch = text.match(/```(?:tsx|jsx|typescript|javascript)?([\s\S]*?)```/i);
      return codeMatch ? codeMatch[1].trim() : text.trim();
    } catch (error: any) {
      console.error("Gemini generation error:", error);
      throw new Error(error?.message || "Failed to generate code.");
    }
  }

  async fixCodeError(code: string, errorMessage: string, stack?: string): Promise<string> {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const contents = `
      CURRENT CODE CAUSING ERROR:
      ${code}

      RUNTIME ERROR MESSAGE:
      ${errorMessage}

      STACK TRACE:
      ${stack || 'N/A'}

      The application crashed in the browser preview. Find the bug (likely a missing import simulation, null access, or syntax error) and provide a fixed version of the COMPLETE file. 
      Ensure 'export default function App()' is used.
    `;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          temperature: 0.0,
          thinkingConfig: { thinkingBudget: 12000 }
        },
      });

      const text = response.text || "";
      const codeMatch = text.match(/```(?:tsx|jsx|typescript|javascript)?([\s\S]*?)```/i);
      return codeMatch ? codeMatch[1].trim() : text.trim();
    } catch (error: any) {
      console.error("Gemini fixing error:", error);
      throw new Error("Self-healing failed. Please fix manually.");
    }
  }
}
