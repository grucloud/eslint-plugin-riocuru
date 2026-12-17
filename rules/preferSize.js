import rubico from "rubico";
import { calls } from "./bindings.js";

const { and, eq, get, not, or, pipe, tap } = rubico;

const lengthKey = eq(get("value"), "length");

// A single key selects the count of the input itself. Longer paths and defaults carry extra information.
export const countPath = or([
  lengthKey,
  and([eq(get("elements.length"), 1), pipe([get("elements.0"), lengthKey])]),
]);

const countSelector = and([
  not(get("async")),
  eq(get("params.length"), 1),
  eq(get("params.0.type"), "Identifier"),
  eq(get("body.type"), "MemberExpression"),
  (node) => pipe(node, [eq(get("body.object.name"), node.params[0].name)]),
  or([
    and([not(get("body.computed")), eq(get("body.property.type"), "Identifier"), eq(get("body.property.name"), "length")]),
    and([get("body.computed"), pipe([get("body.property"), lengthKey])]),
  ]),
]);

const report = (context) => (node) => context.report({ node, messageId: "preferSize" });

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer Rubico size for length selectors" },
    schema: [],
    messages: { preferSize: "Use size from rubico/x/size.js to count the collection." },
  },
  create: (context) => ({
    "CallExpression[arguments.length=1]": tap.if(
      and([pipe([get("arguments.0"), countPath]), calls(context)("get")]),
      report(context),
    ),
    ArrowFunctionExpression: tap.if(countSelector, report(context)),
  }),
};
