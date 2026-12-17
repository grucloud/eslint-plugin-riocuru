import rubico from "rubico";
import { calls } from "./bindings.js";

const { and, eq, get, not, or, pipe } = rubico;

const lengthKey = eq(get("value"), "length");

// A single key selects the count of the input itself. Longer paths and defaults carry extra information.
export const countPath = or([
  lengthKey,
  and([eq(get("elements.length"), 1), pipe([get("elements.0"), lengthKey])]),
]);

export const countSelector = and([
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

export const lengthGet = (context) => and([
  eq(get("type"), "CallExpression"),
  eq(get("arguments.length"), 1),
  pipe([get("arguments.0"), countPath]),
  calls(context)("get"),
]);

// A length selector in this comparison belongs to prefer-is-empty.
export const comparesZero = (context) => and([
  eq(get("type"), "CallExpression"),
  eq(get("arguments.length"), 2),
  (node) => Object.is(node.arguments[1].value, 0),
  or([calls(context)("eq"), calls(context)("gt")]),
]);
