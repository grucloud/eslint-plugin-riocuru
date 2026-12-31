import { all, and, eq, find, get, identity, not, or, pipe, switchCase, tap } from "riocuru";
import { isDefinedLater, stageMember } from "./bindings.js";
import { plus, readsParamOnce, stringPart } from "./noTemplatePrependAppend.js";
import { reportTo } from "./report.js";

const isTemplate = eq(get("type"), "TemplateLiteral");

// The paths, from an arrow, of the values in the string it returns: the expressions of a template,
// and the operands of +
const valuePaths = (path) => (arrow) =>
  pipe(arrow,
    get(path),
    switchCase(
      isTemplate,
      ({ expressions }) => expressions.flatMap((_, index) => valuePaths([...path, "expressions", index])(arrow)),
      plus,
      () => ["left", "right"].flatMap((side) => valuePaths([...path, side])(arrow)),
      () => [path],
    ),
  );

// f or JSON.stringify: a method of another object can need its receiver.
const isPlainFunction = (context) => or(eq(get("type"), "Identifier"), stageMember(context));

// f(x), on the parameter of the arrow
const isCallOnParam = ({ context, arrow }) => and(
  eq(get("type"), "CallExpression"),
  eq(get("arguments.length"), 1),
  eq(get("arguments.0.type"), "Identifier"),
  eq(get("arguments.0.name"), arrow.params[0].name),
  pipe(get("callee"), isPlainFunction(context)),
);

const findCall = (context) => (arrow) =>
  pipe(arrow,
    valuePaths(["body"]),
    find((path) => pipe(arrow, get(path), isCallOnParam({ context, arrow }))),
  );

const report = (context) => ({ arrow, path }) =>
  pipe(arrow,
    get([...path, "callee"]),
    (callee) => ({
      node: arrow,
      messageId: "call",
      data: { callee: context.sourceCode.getText(callee), param: arrow.params[0].name },
    }),
    reportTo(context),
  );

const isString = (context) => or(isTemplate, and(plus, stringPart(context)));

// const render = (x) => "[" + render(x) + "]": the stage would read the function before it is defined.
const isDefined = (context) => ({ arrow, path }) =>
  pipe(arrow, not(isDefinedLater(context)([...path, "callee"])));

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Compute a call on the input in a stage before the string which contains it" },
    schema: [],
    messages: {
      call: "Data first: compute {{callee}}({{param}}) in a stage before the string, pipe({{callee}}, (text) => `...${text}...`).",
    },
  },
  create: (context) => ({
    ArrowFunctionExpression: tap.if(
      and(readsParamOnce(context), pipe(get("body"), isString(context))),
      pipe(
        all({ arrow: identity, path: findCall(context) }),
        tap.if(and(get("path"), isDefined(context)), report(context)),
      ),
    ),
  }),
};
