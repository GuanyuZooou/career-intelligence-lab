import { copyFile, lstat, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { validateWorkspace } from "../site/core.mjs";
import { localizeSyntheticCase } from "../site/case-localization.mjs";
import { hasOperations } from "../site/operations.mjs";
import { discoveryCase } from "../site/discovery-case.mjs";
import { publicFiles } from "./public-files.mjs";

const { values } = parseArgs({ options: { repo: { type: "string" } } });
const repo = values.repo ?? "";
if (repo && !/^[A-Za-z\d-]+\/[\w.-]+$/.test(repo)) throw new Error("Use --repo owner/repository");
const output = new URL("../dist/", import.meta.url);
const site = new URL("../site/", import.meta.url);
await mkdir(output, { recursive: true });
if (!(await lstat(output)).isDirectory()) throw new Error("dist/ must be a regular directory.");
const allowed = new Set([...publicFiles, "repository.json", ".nojekyll"]);
for (const entry of await readdir(output, { withFileTypes: true })) {
  if (!allowed.has(entry.name) || !entry.isFile()) throw new Error("Unexpected item in dist/: " + entry.name);
}
for (const file of publicFiles) {
  if (!(await lstat(new URL(file, site))).isFile()) throw new Error("Public asset must be a regular file: " + file);
}
const sample = validateWorkspace(JSON.parse(await readFile(new URL("case.json", site), "utf8")));
if (sample.mode !== "synthetic") throw new Error("Public build requires a synthetic case.");
if (sample.opportunities.some(hasOperations)) throw new Error("Public case.json must omit workspace operations. Use the dedicated synthetic preview fixture.");
localizeSyntheticCase(sample, "zh-CN");
for (const language of ["en", "zh-CN"]) discoveryCase(language);
await Promise.all(publicFiles.map(file => copyFile(new URL(file, site), new URL(file, output))));
await writeFile(new URL("repository.json", output), JSON.stringify({ repo }) + "\n");
await writeFile(new URL(".nojekyll", output), "");
console.log("Published files staged in dist/ (public demos, journal and guide only).");
