
import { GoogleGenAI, Type, Schema } from "@google/genai";
import { AnalysisResult } from "../types";

const API_KEY = process.env.API_KEY || '';

// Define the strictly typed schema for the JSON response
const analysisSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    meetingSummary: {
      type: Type.OBJECT,
      description: "Detailed executive summary of the meeting.",
      properties: {
        title: { type: Type.STRING, description: "A one line heading for the conversation." },
        attendees: { 
          type: Type.ARRAY, 
          items: { type: Type.STRING },
          description: "List of names of the Speakers identified in the meeting." 
        },
        executiveSummary: {
          type: Type.STRING,
          description: "A concise one-paragraph executive summary of the meeting."
        },
        details: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: "A comprehensive detailed summary of the conversation, organized into exactly three paragraphs (beginning, middle, end)."
        },
        keyPlayers: { 
            type: Type.ARRAY, 
            items: { type: Type.STRING },
            description: "List of names of people referred to in the conversations who might not be present." 
        },
        nextSteps: { 
            type: Type.ARRAY, 
            items: { type: Type.STRING },
            description: "Key takeaways and what should be done next." 
        },
        actionItems: { 
            type: Type.ARRAY, 
            items: { type: Type.STRING },
            description: "Action Items assigned. Format: [From Name to Name : Task Description . ETA : Date]" 
        }
      },
      required: ["title", "attendees", "executiveSummary", "details", "keyPlayers", "nextSteps", "actionItems"]
    },
    transcript: {
      type: Type.ARRAY,
      description: "The diarized transcript of the meeting.",
      items: {
        type: Type.OBJECT,
        properties: {
          speaker: { type: Type.STRING, description: "Speaker label (e.g., Name, Female 1, Speaker 1)" },
          timestamp: { type: Type.STRING, description: "Time format MM:SS" },
          text: { type: Type.STRING, description: "The spoken content" }
        },
        required: ["speaker", "timestamp", "text"]
      }
    },
    sentimentGraph: {
      type: Type.ARRAY,
      description: "Data points representing engagement/sentiment level (0-100) throughout the meeting at regular intervals.",
      items: {
        type: Type.OBJECT,
        properties: {
          timeOffset: { type: Type.NUMBER, description: "Time in minutes from start (e.g. 0.5, 1.0, 1.5)" },
          label: { type: Type.STRING, description: "Display time label e.g. '01:30'" },
          score: { type: Type.NUMBER, description: "Engagement score from 0 (bored/hostile) to 100 (excited/engaged)" }
        },
        required: ["timeOffset", "label", "score"]
      }
    },
    coaching: {
      type: Type.ARRAY,
      description: "Coaching cards for each identified speaker.",
      items: {
        type: Type.OBJECT,
        properties: {
          speakerName: { type: Type.STRING },
          strengths: { 
            type: Type.ARRAY, 
            items: { type: Type.STRING },
            description: "List of 3 things done well"
          },
          improvements: { 
            type: Type.ARRAY, 
            items: { type: Type.STRING },
            description: "List of 3 things to improve"
          }
        },
        required: ["speakerName", "strengths", "improvements"]
      }
    }
  },
  required: ["meetingSummary", "transcript", "sentimentGraph", "coaching"]
};

export const analyzeAudio = async (base64Audio: string, mimeType: string): Promise<AnalysisResult> => {
  if (!API_KEY) {
    throw new Error("API Key is missing");
  }

  const ai = new GoogleGenAI({ apiKey: API_KEY });

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash', 
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Audio
            }
          },
          {
            text: `You are an expert executive coaching AI. Analyze this audio recording of a meeting. 
            
            Perform the following tasks:
            1. Diarize and transcribe the meeting. Identify speakers using the following priority:
               a) Use the speaker's Name if it can be identified from the conversation.
               b) If the name is unknown but gender is identifiable, use 'Male 1', 'Female 1', etc.
               c) If neither is identifiable, use 'Speaker 1', 'Speaker 2', etc.
            2. Analyze the sentiment and engagement level throughout the meeting. Generate data points roughly every 10-15% of the meeting duration to form a graph.
            3. Create a Coaching Card for EACH speaker identified. For each speaker, provide exactly 3 distinct strengths (what they did well) and 3 areas for improvement (what they could have said better).
            4. Create a detailed Meeting Summary that includes:
               - 'Title': A one line heading for the conversation.
               - 'Meeting Attendees': List of speaker names.
               - 'Executive Summary': A concise one-paragraph executive summary.
               - 'Details': A comprehensive detailed summary of the conversation, organized into exactly three paragraphs covering different phases or topics of the meeting. Include as much detail as possible to capture the full context.
               - 'Key Players': Names of people referred to in the conversation.
               - 'Next Steps': Key takeaways and what should be done next.
               - 'Action Items': Assigned tasks. Prefix the action item by the Name of person who gave the action Item and to whom and by when it should be completed. e.g: [From Tom to Speaker 1 : Send the draft email to Vikash . ETA : 2025 Dec 10th].
            
            Return the result strictly as JSON matching the provided schema.`
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: analysisSchema,
        temperature: 0.2, 
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("No response from Gemini");
    }

    return JSON.parse(text) as AnalysisResult;

  } catch (error: any) {
    console.error("Error analyzing audio:", error);
    
    let errorMessage = '';

    if (typeof error === 'string') {
        errorMessage = error;
    } else if (error instanceof Error) {
        errorMessage = error.message;
    } else if (typeof error === 'object' && error !== null) {
        errorMessage = JSON.stringify(error);
    }
    
    // Handle the specific RPC/XHR error which usually implies payload size issues
    if (errorMessage.includes("Rpc failed") || errorMessage.includes("xhr error") || errorMessage.includes("413")) {
      throw new Error("The audio file is too large to process. Please try a shorter recording or compress the file (max 7MB).");
    }
    
    throw error;
  }
};
