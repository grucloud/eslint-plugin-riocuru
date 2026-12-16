import rubico from "rubico";
import isIn from "rubico/x/isIn.js";
import { combinatorName, isEager } from "./bindings.js";
import { RUBICO_COMBINATORS } from "./rubicoCombinators.js";

const { and, get, pipe, tap } = rubico;
const known = isIn(RUBICO_COMBINATORS);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Reserve eager data for pipe and configure other combinators as stages" },
    schema: [],
  },
  create: (context) => ({
    CallExpression: (node) =>
      pipe(node, [
        get("callee"),
        combinatorName(context),
        tap.if(and([known, (name) => pipe(node, [isEager(context)(name)])]), (name) =>
          context.report({
            node,
            message:
              "Pass data to pipe instead of {{name}}: use pipe(data, [{{name}}(...)]) even for one stage.",
            data: { name },
          }),
        ),
      ]),
  }),
};
