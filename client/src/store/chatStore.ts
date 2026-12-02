import { create } from 'zustand';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isAudio?: boolean;
  sql?: string;
  data?: any[];
  timestamp: number;
}

interface ChatState {
  messages: ChatMessage[];
  isProcessing: boolean;
  addMessage: (message: Omit<ChatMessage, 'id' | 'timestamp'>) => void;
  setProcessing: (status: boolean) => void;
  clearMessages: () => void;
}

export const useChatStore = create<ChatState>((set) => ({
  messages: [],
  isProcessing: false,
  addMessage: (msg) => 
    set((state) => ({
      messages: [
        ...state.messages, 
        { ...msg, id: Math.random().toString(36).substring(7), timestamp: Date.now() }
      ]
    })),
  setProcessing: (status) => set({ isProcessing: status }),
  clearMessages: () => set({ messages: [], isProcessing: false }),
}));
