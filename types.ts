
export interface TranscriptSegment {
  speaker: string;
  text: string;
  timestamp: string;
}

export interface SentimentPoint {
  timeOffset: number; // In minutes or seconds relative to start
  label: string; // e.g., "05:00"
  score: number; // 0 to 100
}

export interface CoachingTip {
  point: string;
}

export interface SpeakerCoaching {
  speakerName: string;
  strengths: string[];
  improvements: string[];
}

export interface MeetingSummary {
  title: string;
  attendees: string[];
  executiveSummary: string;
  details: string[];
  keyPlayers: string[];
  nextSteps: string[];
  actionItems: string[];
}

export interface AnalysisResult {
  transcript: TranscriptSegment[];
  sentimentGraph: SentimentPoint[];
  coaching: SpeakerCoaching[];
  meetingSummary: MeetingSummary;
}

export enum AppState {
  IDLE,
  RECORDING,
  ANALYZING,
  COMPLETE,
  ERROR
}
