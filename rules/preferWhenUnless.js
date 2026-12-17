import rubico from "rubico";
import append from "rubico/x/append.js";
import callProp from "rubico/x/callProp.js";
import first from "rubico/x/first.js";
import identity from "rubico/x/identity.js";
import size from "rubico/x/size.js";
import when from "rubico/x/when.js";
import {
  calls, combinatorName, definition, isEagerPipe, isPipe, isPipeFunction, pipeStages, variableOf,
} from "./bindings.js";
import { factoryCall, unary } from "./unary.js";

const { all, and, eq, every, filter, get, gt, map, not, or, pipe, switchCase, tap } = rubico;


// A pipe stage gets one value: every stage of pipe(data, ...), and the later stages of pipe(f, g, ...).
// There, any function fits, whatever its arity.
const pipeCallOf = switchCase([eq(get("parent.type"), "ArrayExpression"), get("parent.parent"), get("parent")]);
const isPipeStage = (context) => (node) => pipe(node, pipeCallOf, and([
  isPipe(context),
  pipe(pipeStages, callProp("includes", node)),
  or([isEagerPipe(context), pipe(pipeStages, callProp("indexOf", node), gt(identity, 0))]),
]));

// An imported name may be a value: CONSTANT_CASE ones are taken for values.
const constantCase = pipe(get("name"), all([identity, callProp("toUpperCase")]), ([name, upper]) => eq(name, upper));
const isImport = (context) => pipe(definition(context), eq(get("type"), "ImportBinding"));
const anyFunction = (context) => or([
  isPipeFunction(context),
  factoryCall({ context, returned: eq(get("type"), "ArrowFunctionExpression") }),
  and([
    eq(get("type"), "Identifier"),
    not(constantCase),
    or([not(variableOf(context)), isImport(context)]),
  ]),
]);
const fits = (context) => (node) => switchCase([
  () => isPipeStage(context)(node),
  or([unary(context), anyFunction(context)]),
  unary(context),
]);

const isIdentity = (context) => eq(combinatorName(context), "identity");
const negated = (context) => and([
  eq(get("type"), "CallExpression"),
  calls(context)("not"),
  eq(get("arguments.length"), 1),
]);
const predicateOf = (context) => switchCase([negated(context), get("arguments.0"), identity]);

const branches = get("arguments.0.elements");
const matches = (context) => and([
  calls(context)("switchCase"),
  eq(get("arguments.0.type"), "ArrayExpression"),
  eq(get("arguments.0.elements.length"), 3),
  (node) => pipe(node,
    branches,
    all([pipe(first, predicateOf(context)), get(1), get(2)]),
    every(fits(context)(node)),
  ),
  pipe(branches, callProp("slice", 1), filter(isIdentity(context)), eq(size, 1)),
]);

// A negated predicate swaps the helper: switchCase([not(p), identity, f]) is when(p, f).
const messageIdOf = (context) => pipe(
  all([pipe(first, negated(context)), pipe(get(1), isIdentity(context))]),
  ([inverted, skip]) => eq(inverted, skip),
  switchCase([identity, () => "when", () => "unless"]),
);
const transformOf = (context) => switchCase([pipe(get(1), isIdentity(context)), get(2), get(1)]);
// The source on one line, cut after 40 characters: a branch can span many lines.
const text = (context) => pipe(
  (node) => context.sourceCode.getText(node),
  callProp("split", "\n"),
  map(callProp("trim")),
  callProp("join", " "),
  when(gt(size, 40), pipe(callProp("slice", 0, 39), append("…"))),
);

const report = (context) => pipe(
  all({
    node: identity,
    messageId: pipe(branches, messageIdOf(context)),
    data: pipe(branches, all({
      predicate: pipe(first, predicateOf(context), text(context)),
      transform: pipe(transformOf(context), text(context)),
    })),
  }),
  (descriptor) => context.report(descriptor),
);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer when or unless for a unary switchCase with an identity branch" },
    schema: [],
    messages: {
      when: "Use when({{predicate}}, {{transform}}) from rubico/x/when.js.",
      unless: "Use unless({{predicate}}, {{transform}}) from rubico/x/unless.js.",
    },
  },
  create: (context) => ({
    "CallExpression[arguments.length=1]": tap.if(matches(context), report(context)),
  }),
};
