
export interface User {
  id: string;
  email: string;
  name: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export interface AppVersion {
  id: string;
  code: string;
  prompt: string;
  timestamp: number;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  messages: Message[];
  history: AppVersion[];
  lastUpdated: number;
  currentVersionId: string | null;
}

export interface GenerationState {
  isGenerating: boolean;
  error: string | null;
}

export type DeviceType = 'desktop' | 'tablet' | 'mobile';
