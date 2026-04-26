import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User } from '@/types/models';

const USER_KEY = 'petmongo.user';
const TOKEN_KEY = 'petmongo.token';
/** SecureStore 在部分机型上偶发读不到时，用 AsyncStorage 镜像兜底 */
const backupKey = (k: string) => `${k}.backup`;

const storage = {
  async get(key: string): Promise<string | null> {
    try {
      if (typeof window !== 'undefined' && !('expo' in (globalThis as any))) {
        return window.localStorage.getItem(key);
      }
      const secure = await SecureStore.getItemAsync(key);
      if (secure) return secure;
      const backup = await AsyncStorage.getItem(backupKey(key));
      if (backup) return backup;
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
      await AsyncStorage.setItem(backupKey(key), value);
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
    await AsyncStorage.removeItem(backupKey(key));
  },
};

type SessionState = {
  user: User | null;
  token: string | null;
  hydrated: boolean;
  setSession: (payload: { user: User; token: string }) => Promise<void>;
  setUser: (user: User | null) => Promise<void>;
  hydrate: () => Promise<void>;
  logout: () => Promise<void>;
};

export const useSessionStore = create<SessionState>((set, get) => ({
  user: null,
  token: null,
  hydrated: false,
  async setSession({ user, token }) {
    set({ user, token });
    await storage.set(USER_KEY, JSON.stringify(user));
    await storage.set(TOKEN_KEY, token);
  },
  async setUser(user) {
    set({ user });
    if (user) {
      await storage.set(USER_KEY, JSON.stringify(user));
    } else {
      await storage.remove(USER_KEY);
      await storage.remove(TOKEN_KEY);
      set({ token: null });
    }
  },
  async hydrate() {
    const [rawUser, token] = await Promise.all([
      storage.get(USER_KEY),
      storage.get(TOKEN_KEY),
    ]);
    if (rawUser && token) {
      try {
        set({
          user: JSON.parse(rawUser) as User,
          token,
          hydrated: true,
        });
        return;
      } catch {
        // fall through
      }
    }
    set({ hydrated: true });
  },
  async logout() {
    await storage.remove(USER_KEY);
    await storage.remove(TOKEN_KEY);
    set({ user: null, token: null });
  },
}));

export const getAuthToken = (): string | null => useSessionStore.getState().token;
export const onUnauthorized = async () => {
  await useSessionStore.getState().logout();
};
