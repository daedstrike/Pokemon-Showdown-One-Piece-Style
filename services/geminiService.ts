import { GoogleGenAI } from "@google/genai";
import { BattlePokemon, Move } from "../types";

// Initialize Gemini
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getBattleStrategy = async (
  playerMon: BattlePokemon, 
  opponentMon: BattlePokemon,
  fieldCondition: string = "None"
): Promise<string> => {
  try {
    const playerMovesStr = playerMon.activeMoves
      .map(m => `- ${m.name} (${m.type}, ${m.power} BP, ${m.category})`)
      .join('\n');

    const prompt = `
You are a competitive Pokemon battle engine advisor (Smogon-style).
Analyze the current turn and suggest the best move.

Current State:
Player: ${playerMon.name} (${playerMon.types.join('/')})
- HP: ${playerMon.currentHp}/${playerMon.maxHp}
- Moves:
${playerMovesStr}

Opponent: ${opponentMon.name} (${opponentMon.types.join('/')})
- HP: ${opponentMon.currentHp}/${opponentMon.maxHp} (Approximate)

Field: ${fieldCondition}

Task: Provide a concise strategy (max 2 sentences) and name the best move to use. 
Example format: "Use [Move Name]. It provides the best coverage against [Opponent] and risks the least."
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "Unable to generate strategy.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "AI Advisor is currently offline (Check API Key).";
  }
};
