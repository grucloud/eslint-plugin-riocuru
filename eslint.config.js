import riocuruPlugin from "./index.js";

export default [
  { ignores: ["node_modules/**"] },
  ...riocuruPlugin.configs.recommended,
  // The plugin runs on riocuru 0.27.0, which has no count yet. Remove this with the next upgrade.
  { rules: { "riocuru/prefer-count": "off" } },
];
