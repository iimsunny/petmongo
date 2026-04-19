import { create } from 'zustand';

type CityState = {
  city: string;
  setCity: (city: string) => void;
};

export const useCityStore = create<CityState>((set) => ({
  city: '上海',
  setCity: (city) => set({ city }),
}));
