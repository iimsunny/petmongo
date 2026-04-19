export const colors = {
  background: '#f6f1ff',
  surface: '#ffffff',
  surfaceAlt: '#f2e9ff',
  primary: '#6c4bff',
  primarySoft: '#ebe5ff',
  textPrimary: '#2a2540',
  textSecondary: '#6a6385',
  accent: '#ff7acb',
  tagGreen: '#6bd39e',
  tagOrange: '#ffb45c',
  tagBlue: '#6ab4ff',
  border: '#efe7ff',
  borderStrong: '#333333',
  shadow: 'rgba(44, 24, 70, 0.08)',
  warningBg: '#fff8e1',
  warningText: '#f57c00',
} as const;

export type AppColors = typeof colors;
