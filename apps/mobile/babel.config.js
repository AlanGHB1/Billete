/** @param {import('@babel/core').ConfigAPI} api */
module.exports = function babelConfig(api) {
  api.cache(true);
  return {
    // NativeWind convierte `className` en estilos de React Native.
    presets: [['babel-preset-expo', { jsxImportSource: 'nativewind' }], 'nativewind/babel'],
  };
};
