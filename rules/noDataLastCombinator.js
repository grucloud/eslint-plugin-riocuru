import rubico from "rubico";
import isIn from "rubico/x/isIn.js";
import { RUBICO_COMBINATORS } from "./rubicoCombinators.js";

const { and, eq, get, gt, pipe, tap } = rubico;

export default {
  meta: {
    type: "suggestion",
    docs: {
      description: "Disallow calling Rubico combinators in data-last form fn(cfg)(data)",
    },
    schema: [],
  },
  create: (context) => ({
    CallExpression: tap.if(
      and([
        eq(get("callee.type"), "CallExpression"),
        gt(get("arguments.length"), 0),
        eq(get("callee.callee.type"), "Identifier"),
        pipe([get("callee.callee.name"), isIn(RUBICO_COMBINATORS)]),
      ]),
      (node) =>
        context.report({
          node,
          message:
            "Avoid data-last call {{name}}(...)(data); feed data into pipe(data, [{{name}}(...)]) first.",
          data: { name: node.callee.callee.name },
        }),
    ),
  }),
};
