// FIX: Import the `Part` type to correctly type the multi-part content array.
import { GoogleGenAI, Type, Part } from "@google/genai";
import type { StoryConfig, StoryPage } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const storyGenerationSchema = {
    type: Type.OBJECT,
    properties: {
        title: {
            type: Type.STRING,
            description: "A creative and catchy title for the story in Arabic."
        },
        pages: {
            type: Type.ARRAY,
            description: "An array of story pages.",
            items: {
                type: Type.OBJECT,
                properties: {
                    pageNumber: {
                        type: Type.INTEGER,
                        description: "The page number, starting from 1."
                    },
                    text: {
                        type: Type.STRING,
                        description: "The Arabic text for this page. It should be engaging for a child."
                    },
                    imagePrompt: {
                        type: Type.STRING,
                        description: "A highly detailed, visually rich prompt in English for an AI image generator. Describe the scene, characters, actions, emotions, and environment. This prompt should be self-contained and not refer to previous pages."
                    }
                },
                required: ["pageNumber", "text", "imagePrompt"]
            }
        }
    },
    required: ["title", "pages"]
};


export async function generateStoryTextAndPrompts(config: StoryConfig): Promise<{ title: string; pages: Omit<StoryPage, 'imageUrl'>[] }> {
    const systemInstruction = `You are a world-class children's storyteller. Your task is to create a captivating story in Arabic based on the user's request.
    - The story must have exactly ${config.pages} pages.
    - The language must be simple and suitable for children aged 5-8.
    - Pay close attention to the style requirements.
    - For each page, you must generate a corresponding, detailed image prompt in English for an AI art generator.
    - If character descriptions or images are provided, ensure they are consistently represented in both the story text and the image prompts.
    - Your entire output MUST be a single, valid JSON object that conforms to the provided schema. Do not include any other text or markdown formatting.`;

    let characterInstructions = '';
    if (config.characters.length > 0) {
        characterInstructions = `\n\n**Character Details:**
        ${config.characters.map(char => {
            const charName = char.name.trim() ? `**Name:** ${char.name}` : `**Character:** A character with no name.`;
            const charDesc = char.description?.trim() ? `**Description/Appearance:** ${char.description}` : (char.image ? '**Description/Appearance:** See provided image.' : '');
            return `
        - ${charName}
        - ${charDesc}
        - CRITICAL: This character MUST be consistently portrayed in the story text and all image prompts based on this information.`;
        }).join('')}
        `;
    }

    let storyIdeaPrompt: string;
    if (config.prompt.trim()) {
        storyIdeaPrompt = config.autoModifyText 
            ? `Please first creatively enhance and expand upon the following story idea, and then write the full story based on your enhanced version: "${config.prompt}"`
            : `Write a story based strictly on the following idea, dividing it into the requested number of pages. Do not introduce new major plot points or characters beyond what is described. The story idea is: "${config.prompt}"`;
    } else {
        storyIdeaPrompt = `Please create a simple and charming story suitable for children based on the character(s) provided below.`;
    }

    const userPrompt = `
    ${storyIdeaPrompt}
    **Number of Pages:** ${config.pages}
    **Apply full Arabic diacritics (Tashkeel):** ${config.useTashkeel ? 'Yes, this is very important.' : 'No.'}
    **Use rhyming prose (Saj'):** ${config.useSaj ? 'Yes, use a beautiful rhyming style.' : 'No.'}
    **Visual Art Style to inspire image prompts:** The image prompts should be tailored to create visuals in a '${config.artStyle.name}' style, which is described as: '${config.artStyle.prompt}'.
    ${characterInstructions}
    
    Now, please generate the story.`;

    // FIX: Explicitly type `parts` as `Part[]` to allow both text and inlineData objects. This resolves the error on line 81.
    const parts: Part[] = [{ text: userPrompt }];
    config.characters.forEach(char => {
        if (char.image) {
            parts.push({
                inlineData: {
                    mimeType: 'image/jpeg',
                    data: char.image,
                },
            });
        }
    });

    const contents = { parts };

    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: contents,
        config: {
            systemInstruction: systemInstruction,
            responseMimeType: "application/json",
            responseSchema: storyGenerationSchema,
        },
    });

    const jsonText = response.text.trim();
    try {
        const parsedJson = JSON.parse(jsonText);
        return parsedJson;
    } catch (e) {
        console.error("Failed to parse JSON response:", jsonText);
        throw new Error("The AI returned an invalid story structure. Please try again.");
    }
}


export async function generateImage(prompt: string, artStylePrompt: string): Promise<string> {
    const fullPrompt = `${prompt}, in the art style of: ${artStylePrompt}`;
    
    const response = await ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: fullPrompt,
        config: {
            numberOfImages: 1,
            outputMimeType: 'image/jpeg',
            aspectRatio: '4:3',
        },
    });

    if (response.generatedImages && response.generatedImages.length > 0) {
        return response.generatedImages[0].image.imageBytes;
    } else {
        throw new Error("Image generation failed.");
    }
}