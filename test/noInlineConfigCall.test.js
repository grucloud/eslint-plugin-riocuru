import assert from "node:assert/strict";
import { describe, it, test } from "node:test";
import { Linter, RuleTester } from "eslint";
import { callProp, pipe, pluck } from "riocuru";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });

const inline = [{ messageId: "inline" }];

tester.run("no-inline-config-call", plugin.rules["no-inline-config-call"], {
  valid: [
    "pipe({\n  region,\n  fetch,\n}, iam, applyTo('ListUsers'))",
    "pipe(rows, drawTable({\n  columns,\n}))",
    "drawTable({ columns })(rows)",
    "iam({\n  region,\n})",
    "iam({\n  region,\n})()",
    "sts({\n  region,\n})('AssumeRole', role)",
    "sts({\n  region,\n})(...args)",
    "iam(config, {\n  region,\n})('ListUsers')",
    "iam([\n  region,\n])('ListUsers')",
    "iam(config)({\n  region,\n})",
    "client.iam({\n  region,\n})('ListUsers')",
    "iam({\n  region,\n}).listUsers('x')",
    // reported by no-data-last-combinator
    "import { all } from 'riocuru'; all({\n  id: get('id'),\n})(row)",
    // reported by no-nested-curried-call
    "iam({\n  region,\n})(name(x))",
  ],
  invalid: [
    {
      code: "iam({\n  region,\n  fetch: mock({ host }),\n})('ListUsers')",
      errors: [{
        message: "Build the object first, pipe({ … }, iam, applyTo(x)), or start from the data, pipe(x, iam({ … })), instead of iam({ … })(x).",
      }],
    },
    { code: "const list = ({ region }) =>\n  iam({\n    region,\n  })(action);", errors: inline },
    { code: "check({\n  Tags: '',\n})('CreateTopic')({ Tags: [] })", errors: inline },
    { code: "import { all } from 'other'; all({\n  id,\n})(row)", errors: inline },
    { code: "import { mergeWith } from 'riocuru'; mergeWith({\n  id,\n})(row)", errors: inline },
  ],
});

const linter = new Linter();
const verifyRules = (code) => pipe(
  linter,
  callProp("verify", code, plugin.configs.recommended),
  pluck("ruleId"),
);

test("recommended config reports the call once", () =>
  assert.deepEqual(
    verifyRules("import { iam } from 'client';\nexport const list = (region) =>\n  iam({\n    region,\n  })('ListUsers');\n"),
    ["riocuru/no-inline-config-call"],
  ));

test("recommended config accepts the pipe", () =>
  assert.deepEqual(
    verifyRules("import { applyTo, objOf, pipe } from 'riocuru';\nimport { iam } from 'client';\nexport const list = pipe(\n  objOf('region'),\n  iam,\n  applyTo('ListUsers'),\n);\n"),
    [],
  ));
