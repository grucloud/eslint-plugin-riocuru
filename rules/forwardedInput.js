import { and, eq, every, filter, get, gt, identity, isIn, not, or, pipe, size } from "riocuru";
import { combinatorName } from "./bindings.js";
import { COMBINATORS } from "./combinators.js";

export const identifier = eq(get("type"), "Identifier");

export const forwardsInput = (name) => pipe(
  get("arguments"),
  and(
    every(or(identifier, eq(get("type"), "Literal"))),
    pipe(filter(and(identifier, eq(get("name"), name))), size, eq(identity, 1)),
  ),
);

export const positionalCall = (context) => and(
  not(get("async")),
  eq(get("params.length"), 1),
  eq(get("params.0.type"), "Identifier"),
  eq(get("body.type"), "CallExpression"),
  not(get("body.optional")),
  gt(get("body.arguments.length"), 1),
  eq(get("body.callee.type"), "Identifier"),
  not((arrow) => Object.is(arrow.body.callee.name, arrow.params[0].name)),
  pipe(get("body.callee"), combinatorName(context), not(isIn(COMBINATORS))),
);
