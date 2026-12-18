import { calls } from "./bindings.js";
import rubico from "rubico";

const { and, eq, get, pipe, tap } = rubico;


const reportFlatten = (context) => (node) =>
  context.report({
    node,
    message:
      "Avoid riocuru flatten (it splits strings into characters); use flatMap with array spreads instead.",
  });

export default {
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow riocuru flatten because it splits strings into characters; use flatMap with array spreads instead",
    },
    schema: [],
  },
  create: (context) => ({
    // import { flatten } from "riocuru"
    ImportSpecifier: tap.if(
      and([eq(get("imported.name"), "flatten"), eq(get("parent.source.value"), "riocuru")]),
      pipe(get("parent"), reportFlatten(context)),
    ),
    CallExpression: tap.if(calls(context)("flatten"), reportFlatten(context)),
  }),
};
