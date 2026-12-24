import { lookup } from "./lookup.js";
import { and, callProp, eq, get, gt, includes, isIn, isString, last, map, not, or, pipe, switchCase, when } from "riocuru";
import { calls, comparesInput, definition, isPipe, pipeStages } from "./bindings.js";

const lengthKey = eq(get("value"), "length");

// A single key selects the count of the input itself. Longer paths and defaults carry extra information.
export const countPath = or(
  lengthKey,
  and(eq(get("elements.length"), 1), pipe(get("elements.0"), lengthKey)),
);

export const countSelector = and(
  not(get("async")),
  eq(get("params.length"), 1),
  eq(get("params.0.type"), "Identifier"),
  eq(get("body.type"), "MemberExpression"),
  (node) => pipe(node, eq(get("body.object.name"), node.params[0].name)),
  or(
    and(not(get("body.computed")), eq(get("body.property.type"), "Identifier"), eq(get("body.property.name"), "length")),
    and(get("body.computed"), pipe(get("body.property"), lengthKey)),
  ),
);

export const lengthGet = (context) => and(
  eq(get("type"), "CallExpression"),
  eq(get("arguments.length"), 1),
  pipe(get("arguments.0"), countPath),
  calls(context)("get"),
);

const NESTED_LENGTH = /^(.+?)(?:\.length|\[length\])$/;

const isNestedString = and(eq(get("type"), "Literal"), pipe(get("value"), isString), ({ value }) => NESTED_LENGTH.test(value));
const isNestedArray = and(
  eq(get("type"), "ArrayExpression"),
  gt(get("elements.length"), 1),
  pipe(get("elements"), last, lengthKey),
);

// get("a.length") or get(["a", "length"]): the count of a nested collection
export const nestedLengthGet = (context) => and(
  eq(get("type"), "CallExpression"),
  eq(get("arguments.length"), 1),
  pipe(get("arguments.0"), or(isNestedString, isNestedArray)),
  calls(context)("get"),
);

// The source of the path to that collection: "a" or ["a"]
export const collectionPath = (context) => pipe(
  get("arguments.0"),
  switchCase(
    isNestedString,
    pipe(({ value }) => NESTED_LENGTH.exec(value)[1], JSON.stringify),
    pipe(
      get("elements"),
      callProp("slice", 0, -1),
      map((element) => context.sourceCode.getText(element)),
      callProp("join", ", "),
      (path) => `[${path}]`,
    ),
  ),
);

const isZero = (node) => Object.is(node.value, 0);

// A length selector in this comparison belongs to prefer-is-empty.
export const comparesZero = (context) => and(
  eq(get("type"), "CallExpression"),
  eq(get("arguments.length"), 2),
  pipe(get("arguments.1"), isZero),
  or(calls(context)("eq"), calls(context)("gt")),
);

const zeroTest = (context) => switchCase(
  and(eq(get("type"), "Identifier"), eq(get("name"), "Boolean"), not(definition(context))),
  "nonempty",
  comparesInput(context)({ name: "eq", bound: isZero }),
  "empty",
  comparesInput(context)({ name: "gt", bound: isZero }),
  "nonempty",
  undefined,
);

// Only adjacent stages count. A selector can also be inside a legacy stage array.
export const pipelineComparison = (context) => (selector) =>
  pipe(selector,
    get("parent"),
    when(eq(get("type"), "ArrayExpression"), get("parent")),
    switchCase(
      and(isPipe(context), pipe(pipeStages, includes(selector))),
      pipe(
        pipeStages,
        (stages) => stages[stages.indexOf(selector) + 1],
        zeroTest(context),
      ),
      undefined,
    ),
  );

// Native emptiness checks: xs.length compared with 0 or 1, !xs.length and !!xs.length.
const isLengthRead = and(
  eq(get("type"), "MemberExpression"),
  not(get("optional")),
  or(
    and(not(get("computed")), eq(get("property.type"), "Identifier"), eq(get("property.name"), "length")),
    and(get("computed"), pipe(get("property"), lengthKey)),
  ),
);

const isCountLiteral = and(eq(get("type"), "Literal"), pipe(get("value"), isIn([0, 1])));

const FLIPPED = new Map([["<", ">"], [">", "<"], ["<=", ">="], [">=", "<="]]);

const KINDS = new Map([
  ["===0", "empty"],
  ["==0", "empty"],
  ["<=0", "empty"],
  ["<1", "empty"],
  ["!==0", "nonempty"],
  ["!=0", "nonempty"],
  [">0", "nonempty"],
  [">=1", "nonempty"],
]);

const comparisonKey = switchCase(
  and(pipe(get("left"), isLengthRead), pipe(get("right"), isCountLiteral)),
  (node) => `${node.operator}${node.right.value}`,
  and(pipe(get("right"), isLengthRead), pipe(get("left"), isCountLiteral)),
  (node) => `${FLIPPED.get(node.operator) ?? node.operator}${node.left.value}`,
  undefined,
);

// "empty", "nonempty" or undefined for a BinaryExpression.
export const lengthComparison = pipe(comparisonKey, lookup(KINDS));

const isNot = and(eq(get("type"), "UnaryExpression"), eq(get("operator"), "!"));

// "empty", "nonempty" or undefined for a UnaryExpression; !!xs.length reports once, on the outer !.
export const lengthNegation = switchCase(
  and(isNot, pipe(get("argument"), isLengthRead), pipe(get("parent"), not(isNot))),
  "empty",
  and(isNot, pipe(get("argument"), isNot), pipe(get("argument.argument"), isLengthRead)),
  "nonempty",
  undefined,
);
