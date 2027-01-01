import riocuruPlugin from "./index.js";

export default [
  { ignores: ["node_modules/**"] },
  ...riocuruPlugin.configs.recommended,
];
