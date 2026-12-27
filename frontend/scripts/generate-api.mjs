// Regenerates src/lib/api/schema.ts from the API's OpenAPI document.
//
// `npm run generate:api` used to put a POSIX default (`${VAR:-...}`) in the npm
// script itself. npm runs scripts through cmd.exe on Windows, which passes that
// text through literally, so the command only worked in a POSIX shell. The
// default lives here instead, where the platform does not matter.
//
// The source is, in order: the first argument, MNEMOS_OPENAPI_URL, or the
// running API. It may be a URL or a path to an openapi.json file; `make
// web-api` writes that file from the backend code, so no stack has to be up.
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const frontend = join(dirname(fileURLToPath(import.meta.url)), "..");

const source =
  process.argv[2] || process.env.MNEMOS_OPENAPI_URL || "http://localhost:8000/openapi.json";
const output = join("src", "lib", "api", "schema.ts");

// The package's own CLI, run by this Node: no shell, so no `.cmd` shim and no
// quoting rules to differ between platforms.
const manifest = require.resolve("openapi-typescript/package.json");
const { bin } = require(manifest);
const cli = join(dirname(manifest), typeof bin === "string" ? bin : bin["openapi-typescript"]);

const result = spawnSync(process.execPath, [cli, source, "--output", output], {
  cwd: frontend,
  stdio: "inherit",
});

if (result.error) {
  console.error(`generate:api could not start openapi-typescript: ${result.error.message}`);
  process.exit(1);
}
if (result.status !== 0) {
  console.error(
    `generate:api failed reading ${source}. Bring the API up, or run \`make web-api\` to generate from the backend code.`,
  );
}
process.exit(result.status ?? 1);
