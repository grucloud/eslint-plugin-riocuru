import rubicoPlugin from "./index.js";

export default [
  { ignores: ["node_modules/**"] },
  ...rubicoPlugin.configs.recommended,
];
