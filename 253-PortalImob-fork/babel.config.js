module.exports = function (api) {
  const isTest = api.env('test');

  return {
    presets: isTest
      ? [
          ['@babel/preset-env', { 
            targets: { node: 'current' },
            modules: 'commonjs' 
          }],
          '@babel/preset-typescript',
        ]
      : ['babel-preset-expo'],
    plugins: isTest
      ? [
          ['@babel/plugin-transform-runtime'],
        ]
      : [
          'react-native-reanimated/plugin',
        ],
  };
};
