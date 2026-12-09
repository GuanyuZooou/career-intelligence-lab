import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { zhCN } from "../site/zh-CN.mjs";

const readPage = name => readFileSync(new URL(`../site/${name}`, import.meta.url), "utf8");

test("all public page messages, accessible names and descriptions have Chinese counterparts", () => {
  for (const page of ["index.html", "explore.html", "journal.html", "guide.html"]) {
    const html = readPage(page);
    const messages = [
      ...html.matchAll(/\bdata-i18n>([^<]+)</g),
      ...html.matchAll(/aria-label="([^"]+)"\s+data-i18n-aria/g),
      ...html.matchAll(/<meta name="description" content="([^"]+)"/g),
      ...html.matchAll(/<title>([^<]+)<\/title>/g),
    ];
    for (const [, message] of messages) {
      assert.ok(Object.hasOwn(zhCN, message.trim()), `${page} is missing a translation for ${message}`);
    }
  }
});

test("the project-wide example leads the homepage and the research case is a separate entry", () => {
  const home = readPage("index.html");
  const first = home.indexOf('id="example-title"');
  const demo = home.indexOf('id="demo"');
  const featured = home.indexOf('id="featured"');
  const discovery = home.indexOf('id="discovery-preview"');
  const workspace = home.indexOf('id="workspace-preview"');
  assert.ok(first >= 0 && first < demo && demo < featured && featured < discovery && discovery < workspace);
  assert.match(home, /href="guide\.html#quickstart"/);
});
