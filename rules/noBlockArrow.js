import rubico from "rubico";
import callProp from "rubico/x/callProp.js";
import isIn from "rubico/x/isIn.js";
import { RUBICO_COMBINATORS } from "./rubicoCombinators.js";

const { and, eq, every, get, gt, not, or, pipe, tap } = rubico;

// Whether an expression defines a function or a pipeline of stages: a stage, to move to the module
const isStage = or([
  pipe([get("type"), isIn(["ArrowFunctionExpression", "FunctionExpression"])]),
  and([eq(get("type"), "CallExpression"), pipe([get("callee.name"), isIn(RUBICO_COMBINATORS)])]),
]);

// A const declaration of values, none a stage
const isValueDeclaration = and([
  eq(get("type"), "VariableDeclaration"),
  eq(get("kind"), "const"),
  pipe([get("declarations"), every(pipe([get("init"), not(isStage)]))]),
]);

// The block of a factory: what it creates once per call and shares with the functions it returns, such as
// the prepared statements of a database, declared as values, then the return of an object of those functions
const isFactoryBlock = pipe([
  get("body.body"),
  and([
    gt(get("length"), 1),
    pipe([callProp("at", -1), and([eq(get("type"), "ReturnStatement"), eq(get("argument.type"), "ObjectExpression")])]),
    pipe([callProp("slice", 0, -1), every(isValueDeclaration)]),
  ]),
]);

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow block-bodied arrow functions, except the block of a factory: const values it creates once, such as prepared statements, then the return of an object",
    },
    schema: [],
  },
  create: (context) => ({
    'ArrowFunctionExpression[body.type="BlockStatement"]': tap.if(not(isFactoryBlock), (node) =>
      context.report({
        node,
        message: "Use an expression body or extract stages instead of a block arrow function.",
      }),
    ),
  }),
};
