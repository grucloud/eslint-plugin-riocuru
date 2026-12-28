import { and, eq, get, pipe, size } from "riocuru";

// The body of a function which only throws: a block arrow is its only form, and it has no flow to compose.
export const isThrowOnly = and(
  eq(get("type"), "BlockStatement"),
  pipe(get("body"), eq(size, 1)),
  eq(get("body.0.type"), "ThrowStatement"),
);
