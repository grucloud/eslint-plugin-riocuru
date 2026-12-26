import { reportTo } from "./report.js";
import { and, eq, get, or, pipe, tap } from "riocuru";

export default {
  meta: {
    type: "suggestion",
    docs: {
      description: "Disallow dynamic bracket lookup arrows in favor of get([key])",
    },
    schema: [],
  },
  create: (context) => ({
    ArrowFunctionExpression: tap.if(
      and(
        eq(get("params.length"), 1),
        eq(get("params.0.type"), "Identifier"),
        eq(get("body.type"), "MemberExpression"),
        get("body.computed"),
        eq(get("body.property.type"), "Identifier"),
        or(
          (node) => pipe(node, eq(get("body.property.name"), node.params[0].name)),
          and(
            eq(get("body.object.type"), "Identifier"),
            (node) => pipe(node, eq(get("body.object.name"), node.params[0].name)),
          ),
        ),
      ),
      pipe((node) => ({
          node,
          message: "Use get([key]) instead of dynamic bracket lookup ({{param}}) => ...[...].",
          data: { param: node.params[0].name },
        }), reportTo(context)),
    ),
  }),
};
