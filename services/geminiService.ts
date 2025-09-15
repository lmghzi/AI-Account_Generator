import { GoogleGenAI, Type } from "@google/genai";
import type { PasswordOptions, UserInfo, GeneratedCredentials } from '../types';

const generatePrompt = (userInfo: UserInfo, passwordOptions: PasswordOptions): string => {
  const { firstName, lastName, interests } = userInfo;
  const { length, includeNumbers, includeSymbols } = passwordOptions;

  let prompt = `Generate 3 creative and unique usernames and 1 secure password based on the following user information and criteria.

User Information:
- First Name: ${firstName || 'N/A'}
- Last Name: ${lastName || 'N/A'}
- Interests: ${interests}

Username Criteria:
- Should be catchy and memorable.
- Can be a mix of their name and interests.
- Avoid generic numbers unless it's clever.

Password Criteria:
- Length: ${length} characters.
- Must include uppercase and lowercase letters.
`;

  if (includeNumbers) {
    prompt += "- Must include numbers.\n";
  }
  if (includeSymbols) {
    prompt += "- Must include symbols (e.g., !, @, #, $, %).";
  }

  return prompt;
};

export const generateCredentials = async (
  userInfo: UserInfo,
  passwordOptions: PasswordOptions,
  apiKey: string
): Promise<GeneratedCredentials> => {
  if (!apiKey) {
    throw new Error("API key is not provided.");
  }
  
  const ai = new GoogleGenAI({ apiKey });

  const prompt = generatePrompt(userInfo, passwordOptions);

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            usernames: {
              type: Type.ARRAY,
              description: "A list of 3 creative usernames.",
              items: {
                type: Type.STRING
              }
            },
            password: {
              type: Type.STRING,
              description: "A secure password that meets all the specified criteria."
            }
          },
          required: ["usernames", "password"]
        }
      }
    });

    const jsonText = response.text.trim();
    const generatedData = JSON.parse(jsonText);

    if (!generatedData.usernames || !generatedData.password) {
      throw new Error("Invalid data structure received from AI.");
    }
    
    return generatedData as GeneratedCredentials;

  } catch (error) {
    console.error("Error calling Gemini API:", error);
    throw error;
  }
};