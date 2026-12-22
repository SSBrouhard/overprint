import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { contrast } from "../src/compiler/index.js";
import { editors } from "../themes/editors.js";
import { ansi, night, pop } from "../themes/palette.js";
import { terminal } from "../themes/terminal.js";
import { web } from "../themes/web.js";

test("ANSI exports agree on the normal and bright banks", () => {
  const files = [
    ["gogh/Overprint Night.yml", /^color_\d+: '(#\w+)'$/gm],
    ["iterm/Overprint Night.yml", /^color_\d+: '(#\w+)'$/gm],
    ["kitty/Overprint Night.conf", /^color\d+ (#\w+)$/gm],
    ["ghostty/Overprint Night", /^palette = \d+=(#\w+)$/gm],
  ];
  assert.equal(new Set(ansi).size, 16);
  for (const [file, pattern] of files) {
    const values = [...terminal[file].matchAll(pattern)];
    assert.deepEqual(
      values.map((m) => m[1].toLowerCase()),
      ansi,
      file,
    );
  }
  for (const color of ansi.slice(1)) {
    assert.ok(contrast(color, night.paper) >= 4.5, color);
  }
  const base = terminal["base16/overprint-night.yaml"];
  for (let i = 0; i < 16; i++) {
    const slot = i.toString(16).toUpperCase();
    assert.match(base, new RegExp(`  base0${slot}: "#[a-f0-9]{6}"`));
  }
});

test("both T3 appearances keep labels and actions legible", () => {
  const theme = editors["t3/overprint.json"];
  assert.equal(theme.appearance, "dark");
  for (const [colors, source] of [
    [theme.colors, night],
    [theme.variants.light, pop],
  ]) {
    assert.equal(colors.canvas, source.paper);
    assert.equal(colors.text, source.ink);
    for (const [fg, bg] of [
      ["textMuted", "canvas"],
      ["sidebarMutedForeground", "sidebar"],
      ["accentForeground", "accent"],
      ["codeForeground", "codeBackground"],
      ["messageForeground", "messageSurface"],
      ["messageActionForeground", "messageAction"],
    ]) {
      assert.ok(contrast(colors[fg], colors[bg]) >= 4.5, fg);
    }
  }
});

test("export creates only new files in a new directory", (t) => {
  const parent = mkdtempSync(join(tmpdir(), "overprint-themes-"));
  t.after(() => rmSync(parent, { recursive: true, force: true }));
  const dir = join(parent, "themes");
  const cli = fileURLToPath(new URL("../themes/export.js", import.meta.url));
  const run = (...args) =>
    spawnSync(process.execPath, [cli, ...args], {
      cwd: parent,
      encoding: "utf8",
    });
  assert.notEqual(run().status, 0);
  const result = run(dir);
  assert.equal(result.status, 0, result.stderr);
  for (const file of Object.keys({ ...editors, ...terminal, ...web })) {
    const text = readFileSync(join(dir, file), "utf8");
    assert.ok(text.endsWith("\n"), file);
    assert.doesNotMatch(text, /undefined|\[object Object\]/);
    if (file.endsWith(".json"))
      assert.deepEqual(JSON.parse(text), editors[file]);
  }
  const slides = readFileSync(join(dir, "marp/overprint.css"), "utf8");
  for (const color of [pop.paper, pop.ink, night.paper, night.ink]) {
    assert.ok(slides.includes(color));
  }
  assert.match(readFileSync(join(dir, "LICENSE-MIT"), "utf8"), /MIT License/);
  assert.match(run(dir).stderr, /EEXIST/);
});
