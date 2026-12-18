import rubico from "rubico";
import identity from "rubico/x/identity.js";
import isString from "rubico/x/isString.js";
import when from "rubico/x/when.js";

const { all, and, eq, get, not, pipe, switchCase } = rubico;

// readFileSync, execSync: a name with a stem before the Sync suffix
const SYNC = /^(.+)Sync$/;

// The name a call reaches: f(...) or a.f(...). A computed a[f](...) or a call of a call has none.
const calleeName = switchCase([
  eq(get("callee.type"), "Identifier"),
  get("callee.name"),
  and([
    eq(get("callee.type"), "MemberExpression"),
    not(get("callee.computed")),
    eq(get("callee.property.type"), "Identifier"),
  ]),
  get("callee.property.name"),
  () => undefined,
]);

const isSync = and([isString, (name) => SYNC.test(name)]);

const syncReport = ({ node, name }) => ({
  node,
  message:
    "Avoid {{name}}: a synchronous call blocks the event loop until it returns. Return the promise of {{stem}} instead, such as from node:fs/promises.",
  data: { name, stem: SYNC.exec(name)[1] },
});

export default {
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow calls to synchronous functions such as readFileSync: they block the event loop. Return a promise instead.",
    },
    schema: [],
  },
  create: (context) => ({
    CallExpression: pipe(
      all({ node: identity, name: calleeName }),
      when(pipe(get("name"), isSync), pipe(syncReport, (descriptor) => context.report(descriptor))),
    ),
  }),
};
