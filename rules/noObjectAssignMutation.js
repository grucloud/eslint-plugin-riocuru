import rubico from "rubico";
import callProp from "rubico/x/callProp.js";

const { and, eq, get, gt, not, pipe, tap } = rubico;

const isErrorConstructor = and([
  eq(get("type"), "NewExpression"),
  eq(get("callee.type"), "Identifier"),
  pipe([get("callee.name"), callProp("endsWith", "Error")]),
]);

export default {
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow in-place Object.assign(target, ...); use Rubico assign({ ... }) except for new Error(...)",
    },
    schema: [],
  },
  create: (context) => ({
    CallExpression: tap.if(
      and([
        eq(get("callee.type"), "MemberExpression"),
        eq(get("callee.object.type"), "Identifier"),
        eq(get("callee.object.name"), "Object"),
        eq(get("callee.property.type"), "Identifier"),
        eq(get("callee.property.name"), "assign"),
        gt(get("arguments.length"), 0),
        pipe([get("arguments.0"), not(isErrorConstructor)]),
      ]),
      (node) =>
        context.report({
          node,
          message:
            "Avoid in-place Object.assign mutation; use Rubico assign({ ... }) (keep Object.assign only for Error metadata).",
        }),
    ),
  }),
};
