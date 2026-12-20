// Hook Capacitor (capacitor:sync:after) : le dossier android/ est généré
// en CI par « cap add android », on y injecte donc les icônes Rifq après
// chaque sync, sans modifier le workflow GitHub. Les PNG sont stockés en
// base64 (.png.b64, texte) car le dépôt est poussé en snapshot UTF-8.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const src = join(process.cwd(), "resources", "android-icons");
const res = join(process.cwd(), "android", "app", "src", "main", "res");
if (!existsSync(res)) {
  console.log("[rifq] android/ absent, icônes non appliquées");
  process.exit(0);
}
for (const dir of readdirSync(src)) {
  const from = join(src, dir);
  const to = join(res, dir);
  mkdirSync(to, { recursive: true });
  for (const file of readdirSync(from)) {
    if (!file.endsWith(".png.b64")) continue;
    const b64 = readFileSync(join(from, file), "utf8").replace(/\s/g, "");
    writeFileSync(join(to, file.slice(0, -4)), Buffer.from(b64, "base64"));
  }
}
mkdirSync(join(res, "values"), { recursive: true });
writeFileSync(
  join(res, "values", "ic_launcher_background.xml"),
  '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#141626</color>\n</resources>\n',
);
console.log("[rifq] icônes Android Rifq appliquées");
