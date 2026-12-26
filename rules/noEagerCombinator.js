import { reportTo } from "./report.js";
import { and, get, isIn, pipe, tap } from "riocuru";
import { combinatorName, isEager } from "./bindings.js";
import { COMBINATORS } from "./combinators.js";

const known = isIn(COMBINATORS);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Reserve eager data for pipe and configure other combinators as stages" },
    schema: [],
  },
  create: (context) => ({
    CallExpression: (node) =>
      pipe(node,
        get("callee"),
        combinatorName(context),
        tap.if(and(known, (name) => pipe(node, isEager(context)(name))), pipe((name) => ({
            node,
            message:
              "Pass data to pipe instead of {{name}}: use pipe(data, {{name}}(...)) even for one stage.",
            data: { name },
          }), reportTo(context)),
        ),
      ),
  }),
};
