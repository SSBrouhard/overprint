import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { editors } from "./editors.js";
import { terminal } from "./terminal.js";
import { web } from "./web.js";

const dir = process.argv[2];
if (!dir || process.argv.length !== 3) {
  throw new Error("Usage: node themes/export.js <new directory>");
}

// Never merge exports into a user's live editor or terminal configuration.
mkdirSync(dir);
for (const [name, value] of Object.entries({
  ...editors,
  ...terminal,
  ...web,
  "marp/overprint.css": readFileSync(
    new URL("./marp/overprint.css", import.meta.url),
    "utf8",
  ),
  "marp/example.md": readFileSync(
    new URL("./marp/example.md", import.meta.url),
    "utf8",
  ),
  "LICENSE-MIT": readFileSync(
    new URL("../LICENSE-MIT", import.meta.url),
    "utf8",
  ),
})) {
  const file = join(dir, name);
  mkdirSync(dirname(file), { recursive: true });
  const text =
    typeof value === "string" ? value : JSON.stringify(value, null, 2);
  writeFileSync(file, text.trimEnd() + "\n", { flag: "wx" });
}
