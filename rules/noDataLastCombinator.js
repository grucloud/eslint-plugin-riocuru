import rubico from "rubico";
import isIn from "rubico/x/isIn.js";
import identity from "rubico/x/identity.js";
import { RUBICO_COMBINATORS } from "./rubicoCombinators.js";
import { combinatorName } from "./bindings.js";

const { eq, get, pipe, switchCase, tap } = rubico;

const diagnostic = switchCase([
  eq(identity, "pipe"),
  () => "Use pipe(data, [f, g]) instead of pipe([f, g])(data).",
  () =>
    "Avoid data-last call {{name}}(...)(data); feed data into pipe(data, [{{name}}(...)]) first.",
]);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Disallow calling Rubico combinators in data-last form fn(cfg)(data)" },
    schema: [],
  },
  create: (context) => ({
    'CallExpression[callee.type="CallExpression"][arguments.length>0]': (node) =>
      pipe(node, [
        get("callee.callee"),
        combinatorName(context),
        tap.if(isIn(RUBICO_COMBINATORS), (name) =>
          context.report({ node, message: diagnostic(name), data: { name } }),
        ),
      ]),
  }),
};
