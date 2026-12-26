import { reportTo } from "./report.js";
import { and, callProp, eq, get, isEmpty, not, pipe, tap } from "riocuru";

const isErrorConstructor = and(
  eq(get("type"), "NewExpression"),
  eq(get("callee.type"), "Identifier"),
  pipe(get("callee.name"), callProp("endsWith", "Error")),
);

export default {
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow in-place Object.assign(target, ...); use riocuru assign({ ... }) except for new Error(...)",
    },
    schema: [],
  },
  create: (context) => ({
    CallExpression: tap.if(
      and(
        eq(get("callee.type"), "MemberExpression"),
        eq(get("callee.object.type"), "Identifier"),
        eq(get("callee.object.name"), "Object"),
        eq(get("callee.property.type"), "Identifier"),
        eq(get("callee.property.name"), "assign"),
        pipe(get("arguments"), not(isEmpty)),
        pipe(get("arguments.0"), not(isErrorConstructor)),
      ),
      pipe((node) => ({
          node,
          message:
            "Avoid in-place Object.assign mutation; use riocuru assign({ ... }) (keep Object.assign only for Error metadata).",
        }), reportTo(context)),
    ),
  }),
};
