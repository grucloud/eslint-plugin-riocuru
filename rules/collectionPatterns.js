import { and, eq, get, not } from "riocuru";

export const method = (name) => and(
  eq(get("type"), "CallExpression"),
  not(get("optional")),
  eq(get("callee.type"), "MemberExpression"),
  not(get("callee.computed")),
  not(get("callee.optional")),
  eq(get("callee.property.name"), name),
);

export const oneArgument = and(
  eq(get("arguments.length"), 1),
  not(eq(get("arguments.0.type"), "SpreadElement")),
);
