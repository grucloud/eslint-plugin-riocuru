import { calls } from "./bindings.js";
import rubico from "rubico";
import isIn from "rubico/x/isIn.js";

const { get, pipe, tap } = rubico;

const FLATTEN_IMPORTS = ["rubico/x/flatten.js", "rubico/x/flatten"];

const reportFlatten = (context) => (node) =>
  context.report({
    node,
    message:
      "Avoid Rubico flatten (it splits strings into characters); use flatMap with array spreads instead.",
  });

export default {
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow Rubico flatten because it splits strings into characters; use flatMap with array spreads instead",
    },
    schema: [],
  },
  create: (context) => ({
    ImportDeclaration: tap.if(
      pipe([get("source.value"), isIn(FLATTEN_IMPORTS)]),
      reportFlatten(context),
    ),
    CallExpression: tap.if(calls(context)("flatten"), reportFlatten(context)),
  }),
};
