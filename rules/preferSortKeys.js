import { and, eq, get, isIn, not, or, pipe, tap } from "riocuru";
import { definition } from "./bindings.js";
import { identifier } from "./forwardedInput.js";
import { reportWith } from "./report.js";

const method = (name) => and(
  eq(get("type"), "CallExpression"),
  not(get("optional")),
  eq(get("arguments.length"), 1),
  eq(get("callee.type"), "MemberExpression"),
  not(get("callee.optional")),
  not(get("callee.computed")),
  eq(get("callee.property.type"), "Identifier"),
  eq(get("callee.property.name"), name),
);

const objectMethod = (context) => (name) => and(
  method(name),
  pipe(get("callee.object"), identifier),
  eq(get("callee.object.name"), "Object"),
  pipe(get("callee.object"), not(definition(context))),
);

// Match the key of an entry, either entry[0] or the binding in [key].
const entryKey = ({ index, operand }) => or(
  and(
    pipe(get(`params.${index}`), identifier),
    eq(get(`${operand}.type`), "MemberExpression"),
    eq(get(`${operand}.computed`), true),
    not(get(`${operand}.optional`)),
    eq(get(`${operand}.property.value`), 0),
    pipe(get(`${operand}.object`), identifier),
    eq(get(`params.${index}.name`), get(`${operand}.object.name`)),
  ),
  and(
    eq(get(`params.${index}.type`), "ArrayPattern"),
    eq(get(`params.${index}.elements.length`), 1),
    pipe(get(`params.${index}.elements.0`), identifier),
    pipe(get(operand), identifier),
    eq(get(`params.${index}.elements.0.name`), get(`${operand}.name`)),
  ),
);

const alphabetical = and(
  eq(get("type"), "ArrowFunctionExpression"),
  not(get("async")),
  eq(get("params.length"), 2),
  pipe(get("body"), method("localeCompare")),
  entryKey({ index: 0, operand: "body.callee.object" }),
  entryKey({ index: 1, operand: "body.arguments.0" }),
);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer sortKeys for plain objects sorted by key with localeCompare" },
    schema: [],
    messages: { sortKeys: "For a plain object, use pipe(object, sortKeys) from riocuru." },
  },
  create: (context) => ({
    'CallExpression[callee.property.name="fromEntries"]': tap.if(
      and(
        objectMethod(context)("fromEntries"),
        pipe(get("arguments.0"), and(
          method("sort"),
          pipe(get("callee.object"), objectMethod(context)("entries")),
          pipe(get("callee.object.arguments.0.type"), not(isIn([
            "SpreadElement", "ArrayExpression", "Literal", "NewExpression", "TemplateLiteral",
          ]))),
          pipe(get("arguments.0"), alphabetical),
        )),
      ),
      reportWith(context)({ messageId: "sortKeys" }),
    ),
  }),
};
