import { describe, it } from "node:test";
import { RuleTester } from "eslint";
import plugin from "../index.js";

RuleTester.describe = describe;
RuleTester.it = it;
const tester = new RuleTester({ languageOptions: { ecmaVersion: "latest", sourceType: "module" } });
const errors = [{ messageId: "redundant" }];

tester.run("no-redundant-promise-all", plugin.rules["no-redundant-promise-all"], {
  valid: [
    "pipe(jobs, jobs => Promise.all(jobs))",
    "pipe(jobs, map(save), launch, files => Promise.all(files))",
    "pipe(jobs, map(save), files => Promise.all(other))",
    "pipe(jobs, map(save), files => Promise.all(files.map(read)))",
    "pipe(jobs, map(save), files => Promise.allSettled(files))",
    "pipe(jobs, map(save), files => Promise.all(files, options))",
    "pipe(jobs, map(save), files => { record(files); return Promise.all(files); })",
    "pipe(jobs, map(save), Promise => Promise.all(Promise))",
    "pipe(jobs, map(save), files => Custom.all(files))",
    "pipe(jobs, jobs => jobs.map(save), files => Promise.all(files))",
    "pipe(jobs, other.map(save), files => Promise.all(files))",
    "import { map } from 'other'; pipe(jobs, map(save), files => Promise.all(files))",
    "import { pipe } from 'other'; pipe(jobs, map(save), files => Promise.all(files))",
    "function work(Promise) { return pipe(map(save), files => Promise.all(files)); }",
  ],
  invalid: [
    { code: "pipe(services, map(save), files => Promise.all(files), check)", errors },
    { code: "pipe(map(save), async files => Promise.all(files))", errors },
    { code: "pipe(map.series(save), files => { return Promise.all(files); })", errors },
    { code: "pipe(jobs, map.pool(4, save), Promise.all)", errors },
    { code: "import { pipe as run, map as each } from 'riocuru'; run(each(save), files => Promise.all(files))", errors },
    { code: "import * as r from 'riocuru'; r.pipe(jobs, [r.map(save), files => Promise.all(files)])", errors },
  ],
});
