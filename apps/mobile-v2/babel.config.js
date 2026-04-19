// Expo SDK 50+ 的 Metro 已原生支持 tsconfig.json 的 paths，
// 所以这里只需要 babel-preset-expo + reanimated 插件。
module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: ['react-native-reanimated/plugin'],
  };
};
