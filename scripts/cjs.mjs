import { readdirSync, readFileSync, writeFileSync, unlinkSync, renameSync } from "node:fs";

const dir = "dist/cjs";
for (const f of readdirSync(dir)) {
  if (f.endsWith(".d.ts")) {
    renameSync(`${dir}/${f}`, `${dir}/${f.replace(/\.d\.ts$/, ".d.cts")}`);
  } else if (f.endsWith(".js")) {
    const src = readFileSync(`${dir}/${f}`, "utf8").replace(/require\("(\.\/[^"]+)\.js"\)/g, 'require("$1.cjs")');
    writeFileSync(`${dir}/${f.replace(/\.js$/, ".cjs")}`, src);
    unlinkSync(`${dir}/${f}`);
  }
}
