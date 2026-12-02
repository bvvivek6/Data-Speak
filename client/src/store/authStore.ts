import { create } from 'zustand';
import {
  UserAccount,
  TOKEN_STORAGE_KEY,
  fetchCurrentUser,
  login as loginApi,
  signup as signupApi,
} from '../api';
import { useChatStore } from './chatStore';

interface AuthState {
  user: UserAccount | null;
  token: string | null;
  isCheckingAuth: boolean;
  setSession: (user: UserAccount, token: string) => void;
  setUser: (user: UserAccount) => void;
  login: (name: string, password: string) => Promise<void>;
  signup: (name: string, password: string, email?: string) => Promise<void>;
  logout: () => void;
  checkAuth: () => Promise<void>;
}

const initialToken = localStorage.getItem(TOKEN_STORAGE_KEY);

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: initialToken,
  isCheckingAuth: Boolean(initialToken),

  setSession: (user, token) => {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    set({ user, token, isCheckingAuth: false });
  },

  setUser: (user) => set({ user }),

  login: async (name, password) => {
    const { user, token } = await loginApi({ name, password });
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    set({ user, token, isCheckingAuth: false });
  },

  signup: async (name, password, email) => {
    const { user, token } = await signupApi({ name, password, email });
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
    set({ user, token, isCheckingAuth: false });
  },

  logout: () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    useChatStore.getState().clearMessages();
    set({ user: null, token: null, isCheckingAuth: false });
  },

  checkAuth: async () => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) {
      set({ user: null, token: null, isCheckingAuth: false });
      return;
    }

    set({ isCheckingAuth: true });
    try {
      const { user } = await fetchCurrentUser();
      set({ user, token, isCheckingAuth: false });
    } catch {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      set({ user: null, token: null, isCheckingAuth: false });
    }
  },
}));
