import rubico from "rubico";
import identity from "rubico/x/identity.js";
import isIn from "rubico/x/isIn.js";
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

// The functions of node:fs whose promise version node:fs/promises exports by the same name
const FS_PROMISES = [
  "access", "appendFile", "chmod", "chown", "copyFile", "cp", "glob", "lchmod", "lchown", "link", "lstat",
  "lutimes", "mkdir", "mkdtemp", "open", "opendir", "readFile", "readdir", "readlink", "realpath", "rename",
  "rm", "rmdir", "stat", "statfs", "symlink", "truncate", "unlink", "utimes", "writeFile",
];

// The Node functions whose asynchronous version takes a callback: node:child_process, node:crypto, node:zlib
const CALLBACKS = [
  "exec", "execFile",
  "generateKey", "generateKeyPair", "hkdf", "pbkdf2", "randomBytes", "randomFill", "scrypt",
  "brotliCompress", "brotliDecompress", "deflate", "deflateRaw", "gunzip", "gzip", "inflate", "inflateRaw", "unzip",
];

const BLOCKS = "Avoid {{name}}: a synchronous call blocks the event loop until it returns.";

const advices = {
  fs: `${BLOCKS} Return the promise of {{stem}} from node:fs/promises instead.`,
  exists: `${BLOCKS} Return the promise of access from node:fs/promises instead: it rejects when the path is missing.`,
  callback: `${BLOCKS} Return the promise of promisify({{stem}}) instead, with promisify from node:util.`,
  other: `${BLOCKS} Return the promise of an asynchronous version instead.`,
};

const adviceOf = switchCase([
  eq(identity, "exists"), () => advices.exists,
  isIn(FS_PROMISES), () => advices.fs,
  isIn(CALLBACKS), () => advices.callback,
  () => advices.other,
]);

const syncReport = ({ node, name }) => pipe(name,
  (name) => SYNC.exec(name)[1],
  (stem) => ({ node, message: adviceOf(stem), data: { name, stem } }),
);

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
