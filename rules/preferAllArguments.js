import { reportTo } from "./report.js";
import { and, every, get, or, pipe, pluck, some, tap } from "riocuru";
import { positionalCall } from "./forwardedInput.js";
import { selector, transform } from "./derivedInput.js";

const matches = ({ names, derived }) => and(
  every(or(selector(names), derived)),
  some(derived),
);

const derivedArguments = (context) => (arrow) =>
  pipe(arrow, get("params"), pluck("name"), (names) =>
    pipe(arrow, get("body.arguments"), matches({
      names, derived: transform({ context, arrow, names }),
    })),
  );

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer all for positional arguments derived from the same input" },
    schema: [],
    messages: {
      preferAllArguments: "Use all to derive arguments from the same input before calling {{callee}}.",
    },
  },
  create: (context) => ({
    ArrowFunctionExpression: tap.if(and(positionalCall(context), derivedArguments(context)), pipe((node) => ({ node, messageId: "preferAllArguments", data: { callee: node.body.callee.name } }), reportTo(context)),
    ),
  }),
};
