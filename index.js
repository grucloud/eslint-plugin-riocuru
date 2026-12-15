import noBlockArrow from "./rules/noBlockArrow.js";
import noDataLastCombinator from "./rules/noDataLastCombinator.js";
import noDestructurePipeWrapper from "./rules/noDestructurePipeWrapper.js";
import noEagerComputedPipe from "./rules/noEagerComputedPipe.js";
import noImperativeControlFlow from "./rules/noImperativeControlFlow.js";
import noObjectAssignMutation from "./rules/noObjectAssignMutation.js";
import noPassthroughWrapper from "./rules/noPassthroughWrapper.js";

export const rules = {
  "no-block-arrow": noBlockArrow,
  "no-data-last-combinator": noDataLastCombinator,
  "no-destructure-pipe-wrapper": noDestructurePipeWrapper,
  "no-eager-computed-pipe": noEagerComputedPipe,
  "no-imperative-control-flow": noImperativeControlFlow,
  "no-object-assign-mutation": noObjectAssignMutation,
  "no-passthrough-wrapper": noPassthroughWrapper,
};

const plugin = {
  meta: {
    name: "@grucloud/eslint-plugin-rubico",
    version: "0.1.0",
  },
  rules,
  configs: {},
};

export const configs = {
  recommended: [
    {
      plugins: { rubico: plugin },
      rules: {
        "rubico/no-block-arrow": "error",
        "rubico/no-data-last-combinator": "error",
        "rubico/no-destructure-pipe-wrapper": "error",
        "rubico/no-eager-computed-pipe": "error",
        "rubico/no-imperative-control-flow": "error",
        "rubico/no-object-assign-mutation": "error",
        "rubico/no-passthrough-wrapper": "error",
      },
    },
  ],
};

plugin.configs = configs;

export default plugin;
