import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from '@/types/models';

const USER_KEY = 'petmongo.user';

const storage = {
  async get(key: string): Promise<string | null> {
    try {
      if (typeof window !== 'undefined' && !('expo' in (globalThis as any))) {
        return window.localStorage.getItem(key);
      }
      const secure = await SecureStore.getItemAsync(key);
      if (secure) return secure;
      return AsyncStorage.getItem(key);
    } catch {
      return null;
    }
  },
  async set(key: string, value: string): Promise<void> {
    try {
      if (typeof window !== 'undefined' && !('expo' in (globalThis as any))) {
        window.localStorage.setItem(key, value);
        return;
      }
      await SecureStore.setItemAsync(key, value);
    } catch {
      await AsyncStorage.setItem(key, value);
    }
  },
  async remove(key: string): Promise<void> {
    try {
      if (typeof window !== 'undefined' && !('expo' in (globalThis as any))) {
        window.localStorage.removeItem(key);
        return;
      }
      await SecureStore.deleteItemAsync(key);
    } catch {
      await AsyncStorage.removeItem(key);
    }
  },
};

type SessionState = {
  user: User | null;
  hydrated: boolean;
  setUser: (user: User | null) => Promise<void>;
  hydrate: () => Promise<void>;
  logout: () => Promise<void>;
};

export const useSessionStore = create<SessionState>((set) => ({
  user: null,
  hydrated: false,
  async setUser(user) {
    set({ user });
    if (user) {
      await storage.set(USER_KEY, JSON.stringify(user));
    } else {
      await storage.remove(USER_KEY);
    }
  },
  async hydrate() {
    const raw = await storage.get(USER_KEY);
    if (raw) {
      try {
        set({ user: JSON.parse(raw) as User, hydrated: true });
        return;
      } catch {
        // fall through
      }
    }
    set({ hydrated: true });
  },
  async logout() {
    await storage.remove(USER_KEY);
    set({ user: null });
  },
}));
