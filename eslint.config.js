import riocuruPlugin from "./index.js";

export default [
  { ignores: ["node_modules/**"] },
  ...riocuruPlugin.configs.recommended,
  // Until riocuru publishes the method shortcuts and this package updates its dependency
  { rules: { "riocuru/no-callprop-method": "off" } },
];
