import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'Pétmongo',
  slug: 'petmongo',
  scheme: 'petmongo',
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  newArchEnabled: true,
  splash: {
    image: './assets/splash-icon.png',
    resizeMode: 'contain',
    backgroundColor: '#f6f1ff',
  },
  assetBundlePatterns: ['**/*'],
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.petmongo.app',
    infoPlist: {
      NSCameraUsageDescription: '上传宠物友好资源照片时需要使用相机。',
      NSPhotoLibraryUsageDescription: '上传宠物友好资源照片时需要访问相册。',
      NSLocationWhenInUseUsageDescription: '根据所在城市推荐附近的宠物友好资源。',
    },
  },
  android: {
    package: 'com.petmongo.app',
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#f6f1ff',
    },
    edgeToEdgeEnabled: true,
    permissions: [
      'CAMERA',
      'READ_EXTERNAL_STORAGE',
      'ACCESS_FINE_LOCATION',
      'ACCESS_COARSE_LOCATION',
    ],
  },
  web: {
    favicon: './assets/favicon.png',
    bundler: 'metro',
  },
  extra: {
    apiBaseUrl:
      process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://localhost:3000',
  },
  plugins: ['expo-secure-store'],
};

export default config;
