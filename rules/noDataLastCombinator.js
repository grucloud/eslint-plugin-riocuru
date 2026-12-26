import { reportTo } from "./report.js";
import { eq, get, isIn, pipe, switchCase, tap } from "riocuru";
import { COMBINATORS } from "./combinators.js";
import { combinatorName } from "./bindings.js";

const diagnostic = switchCase(
  eq("pipe"),
  "Use pipe(data, f, g) instead of pipe(f, g)(data).",
  "Avoid data-last call {{name}}(...)(data); feed data into pipe(data, {{name}}(...)) first.",
);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Disallow calling riocuru combinators in data-last form fn(cfg)(data)" },
    schema: [],
  },
  create: (context) => ({
    'CallExpression[callee.type="CallExpression"][arguments.length>0]': (node) =>
      pipe(node,
        get("callee.callee"),
        combinatorName(context),
        tap.if(isIn(COMBINATORS), pipe((name) => ({ node, message: diagnostic(name), data: { name } }), reportTo(context)),
        ),
      ),
  }),
};
