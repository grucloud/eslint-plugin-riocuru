import { and, eq, get, isIn, not, or, pipe, tap } from "riocuru";
import { isPrefixOrSuffix, plus, stringPart } from "./noTemplatePrependAppend.js";
import { reportWith } from "./report.js";

const isText = pipe(get("type"), isIn(["Literal", "TemplateLiteral"]));

// "a long text " + `which goes on ${here}`: + only splits the text over several lines.
const isSplitText = or(
  isText,
  and(
    plus,
    pipe(get("left"), (left) => isSplitText(left)),
    pipe(get("right"), (right) => isSplitText(right)),
  ),
);

// "`" + name + "`": a template would have to escape it.
const needsEscape = or(
  and(eq(get("type"), "Literal"), pipe(get("raw"), (raw) => /`|\$\{/.test(raw))),
  and(
    plus,
    or(
      pipe(get("left"), (left) => needsEscape(left)),
      pipe(get("right"), (right) => needsEscape(right)),
    ),
  ),
);

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Prefer a template string to concatenating strings and values with +" },
    schema: [],
    messages: {
      concat: "Use a template string, `...${value}...`, instead of concatenating with +.",
    },
  },
  create: (context) => ({
    BinaryExpression: tap.if(
      and(
        plus,
        not(pipe(get("parent"), plus)),
        stringPart(context),
        not(isSplitText),
        not(needsEscape),
        // no-template-prepend-append reports these ones: prepend("a") and append("b")
        not(pipe(get("parent"), isPrefixOrSuffix(context))),
      ),
      reportWith(context)({ messageId: "concat" }),
    ),
  }),
};
