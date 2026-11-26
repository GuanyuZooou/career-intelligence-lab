import { createHash, randomUUID } from "node:crypto";
import { closeSync, fsyncSync, openSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { prepareUpdate, validateWorkspace } from "../site/core.mjs";

export const maxWorkspaceBytes = 4 * 1024 * 1024;
const serialize = value => JSON.stringify(value, null, 2) + "\n";
const revisionOf = value => createHash("sha256").update(value).digest("hex");

export function readWorkspace(path) {
  const raw = readFileSync(path);
  if (raw.length > maxWorkspaceBytes) throw new Error("Workspace exceeds the 4 MB MVP limit.");
  return {
    data: validateWorkspace(JSON.parse(raw.toString("utf8").replace(/^\uFEFF/, ""))),
    revision: revisionOf(raw),
  };
}

export function initializeWorkspace(path, data) {
  const raw = serialize(validateWorkspace(data));
  writeFileSync(path, raw, { flag: "wx", mode: 0o600 });
}

export class WorkspaceConflict extends Error {}

export function commitWorkspace(path, proposed, expectedRevision) {
  const lockPath = path + ".lock-workspace";
  let lock;
  try {
    lock = openSync(lockPath, "wx", 0o600);
  } catch (error) {
    if (error.code === "EEXIST") throw new WorkspaceConflict("Workspace is locked. Retry after the current writer finishes.");
    throw error;
  }
  try {
    const current = readWorkspace(path);
    if (current.revision !== expectedRevision) {
      throw new WorkspaceConflict("Workspace changed. Reload and reconcile your edits before saving.");
    }
    const data = prepareUpdate(current.data, proposed);
    const raw = serialize(data);
    if (Buffer.byteLength(raw) > maxWorkspaceBytes) throw new Error("Workspace exceeds the 4 MB MVP limit.");
    const pending = join(dirname(path), randomUUID() + ".pending-workspace");
    const fd = openSync(pending, "wx", 0o600);
    try {
      try {
        writeFileSync(fd, raw);
        fsyncSync(fd);
      } finally {
        closeSync(fd);
      }
      renameSync(pending, path);
    } catch (error) {
      if (error.code !== "ENOENT") unlinkSync(pending);
      throw error;
    }
    return { data, revision: revisionOf(raw) };
  } finally {
    closeSync(lock);
    unlinkSync(lockPath);
  }
}
