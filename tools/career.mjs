import { createServer } from "node:http";
import { mkdtempSync, readFileSync, realpathSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { coverage, emptyWorkspace, mappingRows, materialSubmission, renderMaterial, renderReport, renderShareableMaterial, validateWorkspace } from "../site/core.mjs";
import { auditMaterial, auditProposal, compareMaterials, crossMaterialFindings } from "../site/trust.mjs";
import { localizeSyntheticCase } from "../site/case-localization.mjs";
import { seedOperationsExample } from "../site/operations-example.mjs";
import { planActions } from "../site/operations.mjs";
import { publicFiles } from "./public-files.mjs";
import { commitWorkspace, initializeWorkspace, maxWorkspaceBytes, readWorkspace, WorkspaceConflict } from "./workspace-file.mjs";

const root = realpathSync(fileURLToPath(new URL("../", import.meta.url)));
const homePage = new URL("../site/", import.meta.url);

function outsideProject(path, exists) {
  const target = exists ? realpathSync(path) : join(realpathSync(dirname(path)), basename(path));
  const subpath = relative(root, target);
  if (!subpath || (!isAbsolute(subpath) && subpath !== ".." && !subpath.startsWith(".." + sep))) {
    throw new Error("Choose a workspace JSON file outside the product repository.");
  }
  return target;
}

function readProposal(path) {
  const raw = readFileSync(path);
  if (raw.length > maxWorkspaceBytes) throw new Error("Proposal exceeds the 4 MB limit.");
  return JSON.parse(raw.toString("utf8").replace(/^\uFEFF/, ""));
}

function json(response, code, data) {
  response.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  response.end(JSON.stringify(data));
}

async function receiveJSON(request) {
  if (Number(request.headers["content-length"]) > maxWorkspaceBytes) throw new Error("Workspace exceeds 4 MB.");
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > maxWorkspaceBytes) throw new Error("Workspace exceeds 4 MB.");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

function serve(port, workspacePath) {
  const privateFiles = {
    "/workspace/": new URL("../workspace/index.html", import.meta.url),
    "/workspace/app.mjs": new URL("../workspace/app.mjs", import.meta.url),
    "/workspace/workspace.css": new URL("../workspace/workspace.css", import.meta.url),
  };
  const publicPaths = new Map(publicFiles.map(file => ["/" + file, new URL(file, homePage)]));
  publicPaths.set("/", publicPaths.get("/index.html"));
  const types = {
    html: "text/html; charset=utf-8", mjs: "text/javascript; charset=utf-8", css: "text/css; charset=utf-8",
    json: "application/json; charset=utf-8", png: "image/png",
  };
  const server = createServer(async (request, response) => {
    const host = `127.0.0.1:${server.address().port}`;
    const origin = "http://" + host;
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("Referrer-Policy", "no-referrer");
    response.setHeader("Content-Security-Policy",
      "default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
    if (request.headers.host !== host) return json(response, 403, { error: "Use the printed loopback URL." });
    const route = request.url.split("?")[0];
    if (route === "/api/workspace" && workspacePath) {
      if (request.headers["x-career-workspace"] !== "1" ||
          (request.headers.origin && request.headers.origin !== origin)) {
        return json(response, 403, { error: "Same-origin workspace request required." });
      }
      try {
        if (request.method === "GET") return json(response, 200, readWorkspace(workspacePath));
        if (request.method === "PUT") {
          if (request.headers.origin !== origin || request.headers["content-type"] !== "application/json") {
            return json(response, 403, { error: "Same-origin JSON request required." });
          }
          const revision = request.headers["if-match"];
          if (!/^[a-f0-9]{64}$/.test(revision ?? "")) return json(response, 428, { error: "Workspace revision required." });
          return json(response, 200, commitWorkspace(workspacePath, await receiveJSON(request), revision));
        }
        return json(response, 405, { error: "Unsupported workspace method." });
      } catch (error) {
        return json(response, error instanceof WorkspaceConflict ? 409 : 400, { error: error.message });
      }
    }
    if (request.method !== "GET") return json(response, 405, { error: "Only GET is available for this path." });
    if (route === "/repository.json") return json(response, 200, { repo: "" });
    const file = publicPaths.get(route) ?? (workspacePath && Object.hasOwn(privateFiles, route) ? privateFiles[route] : undefined);
    if (!file) return json(response, 404, { error: "Unknown page." });
    try {
      const body = await readFile(file);
      const extension = file.pathname.split(".").at(-1);
      response.writeHead(200, { "Content-Type": types[extension], "Cache-Control": "no-store" });
      response.end(body);
    } catch {
      json(response, 404, { error: "Page unavailable." });
    }
  });
  server.on("error", error => {
    console.error(error.code === "EADDRINUSE" ? "Port is already in use. Choose another --port." : error.message);
    process.exitCode = 1;
  });
  server.listen(port, "127.0.0.1", () => {
    console.log(`Public demo: http://127.0.0.1:${server.address().port}/`);
    if (workspacePath) console.log(`Workspace: http://127.0.0.1:${server.address().port}/workspace/\nData file: ${workspacePath}`);
  });
}

const help = `Career Intelligence Lab · Node.js 22+
  demo [--port 4173] [--source-language en|zh-CN]
                                         Start the public and synthetic workspace demos
  site [--port 4173]                      Serve only the public demo
  init --data PATH [--sample] [--source-language en|zh-CN]
                                         Create a private or synthetic workspace outside this project
  serve --data PATH [--port 4173]         Open a specific workspace
  validate --data PATH                    Check records and show requirement coverage
  revision --data PATH                    Print the current revision before reading or proposing edits
  apply --data PATH --from PATH --expect REVISION
                                         Validate and apply a proposed snapshot with a revision check
  review-material --data PATH --opportunity ID [--material ID | --from PATH] [--against ID]
                                         Inspect a saved or proposed draft; return JSON findings
  export-material --data PATH --opportunity ID --material ID [--share]
                                         Print an internal Markdown draft or checked shareable copy
  inspect-opportunity --data PATH --opportunity ID
                                         Print the internal research, mapping and decision report
  plan --data PATH                       Print private open actions and scheduled overlaps as JSON
  check-protocol --data PATH --opportunity ID --material ID
                                         Print checks for the exact application copy without exporting it
`;

try {
  const { values, positionals } = parseArgs({
    options: {
      data: { type: "string" }, from: { type: "string" }, expect: { type: "string" },
      port: { type: "string", default: "4173" }, sample: { type: "boolean" }, help: { type: "boolean" },
      "source-language": { type: "string", default: "en" },
      opportunity: { type: "string" }, material: { type: "string" }, against: { type: "string" }, share: { type: "boolean" },
    },
    allowPositionals: true,
  });
  const [command] = positionals;
  const port = Number(values.port);
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error("Expected a valid TCP port.");
  const sourceLanguage = values["source-language"];
  if (!["en", "zh-CN"].includes(sourceLanguage)) throw new Error("Use --source-language en or zh-CN.");
  const sample = () => localizeSyntheticCase(
    validateWorkspace(JSON.parse(readFileSync(new URL("case.json", homePage), "utf8"))), sourceLanguage);
  const commands = ["init", "serve", "validate", "revision", "apply", "review-material", "export-material", "inspect-opportunity", "plan", "check-protocol"];
  if (!command || values.help) console.log(help);
  else if (command === "site") serve(port);
  else if (command === "demo") {
    const file = join(mkdtempSync(join(tmpdir(), "career-lab-")), "synthetic.json");
    initializeWorkspace(file, seedOperationsExample(sample(), sourceLanguage));
    serve(port, file);
  } else if (commands.includes(command)) {
    if (!values.data) throw new Error("--data is required.");
    const path = outsideProject(resolve(values.data), command !== "init");
    if (command === "init") {
      const data = values.sample ? sample() : emptyWorkspace();
      data.preferences.sourceLanguage = sourceLanguage;
      initializeWorkspace(path, data);
      console.log(`Created ${path}`);
    }
    if (command === "serve") {
      readWorkspace(path);
      serve(port, path);
    }
    if (command === "validate") {
      const { data } = readWorkspace(path);
      console.log(JSON.stringify({
        status: "valid", mode: data.mode, opportunities: data.opportunities.map(opportunity => ({
          id: opportunity.id, ...coverage(mappingRows(data, opportunity)),
        })),
      }, null, 2));
    }
    if (command === "revision") console.log(readWorkspace(path).revision);
    if (command === "plan") {
      const rows = planActions(readWorkspace(path).data.opportunities);
      console.log(JSON.stringify(rows.map(({ op, action, conflicts }) => ({
        opportunityId: op.id, ...action, overlaps: conflicts.map(row => ({ opportunityId: row.op.id, actionId: row.action.id })),
      })), null, 2));
    }
    if (command === "apply") {
      if (!values.from || !/^[a-f0-9]{64}$/.test(values.expect ?? "")) throw new Error("--from and --expect revision are required.");
      const proposal = outsideProject(resolve(values.from), true);
      if (proposal === path) throw new Error("--from must be a separate proposal file.");
      console.log(commitWorkspace(path, readProposal(proposal), values.expect).revision);
    }
    if (["review-material", "export-material", "inspect-opportunity", "check-protocol"].includes(command)) {
      const { data } = readWorkspace(path);
      const op = data.opportunities.find(item => item.id === values.opportunity);
      if (!op) throw new Error("Choose an existing opportunity ID with --opportunity.");
      const selected = op.materials.find(item => item.id === values.material);
      if (command === "inspect-opportunity") {
        process.stdout.write(renderReport(data, op));
      } else if (command === "check-protocol") {
        if (!selected || selected.snapshot.release?.audience !== "application") throw new Error("Choose a saved application material ID.");
        const { format, check } = materialSubmission(data, selected);
        console.log(JSON.stringify({ format, check: check ?? null }, null, 2));
      } else if (command === "export-material") {
        if (!selected) throw new Error("Choose an existing material ID with --material.");
        process.stdout.write(values.share ? renderShareableMaterial(data, selected) : renderMaterial(selected));
      } else {
        if (Boolean(values.material) === Boolean(values.from)) throw new Error("Choose --material or --from.");
        const baseline = op.materials.find(item => item.id === values.against);
        if (values.against && !baseline) throw new Error("Unknown baseline material ID.");
        let report;
        if (values.from) {
          report = auditProposal(data, readProposal(outsideProject(resolve(values.from), true)), baseline);
        } else {
          if (!selected) throw new Error("Choose an existing material ID with --material.");
          report = {
            findings: auditMaterial(data, selected), changes: baseline ? compareMaterials(baseline, selected) : [],
            crossMaterial: crossMaterialFindings(data, selected),
          };
        }
        console.log(JSON.stringify(report, null, 2));
      }
    }
  } else throw new Error(help);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
