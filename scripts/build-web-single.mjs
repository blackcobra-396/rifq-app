// Génère la version web Rifq en UN seul fichier HTML autonome
// (iPhone Safari, ordinateur, file://, partage par message/e-mail).
//
// Usage :
//   npm run build:web-single
//   node scripts/build-web-single.mjs [chemin-de-sortie.html]
// Sortie par défaut : dist-web-single/rifq-web.html
// (copier ensuite vers l'endroit de partage, ex. your_files/rifq-web/).
//
// Étapes : build Vite avec vite.web-single.config.ts (inlineDynamicImports,
// cssCodeSplit false, assetsInlineLimit énorme, base ./), puis inline du
// JS et du CSS dans le HTML, logo en data-URI, apple-touch-icon PNG 180
// généré depuis resources/icon.png.b64 (ffmpeg si présent, sinon icône
// d'origine en data-URI). Aucune dépendance ajoutée.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const root = process.cwd();
const outFile = process.argv[2]
  ? join(root, process.argv[2])
  : join(root, "dist-web-single", "rifq-web.html");

execFileSync("npx", ["tsc", "--noEmit"], { cwd: root, stdio: "inherit" });
execFileSync("npx", ["vite", "build", "--config", "vite.web-single.config.ts"], {
  cwd: root,
  stdio: "inherit",
});

const distDir = join(root, "dist-web-single");
let html = readFileSync(join(distDir, "index.html"), "utf8");

// Inline CSS : <link rel="stylesheet" ... href="./assets/index-*.css">
html = html.replace(
  /<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g,
  (_m, href) => {
    const css = readFileSync(join(distDir, href.replace(/^\.\//, "")), "utf8");
    return `<style>\n${css}\n</style>`;
  },
);
// Inline JS : <script type="module" ... src="./assets/index-*.js"></script>
html = html.replace(
  /<script[^>]*src="([^"]+\.js)"[^>]*><\/script>/g,
  (_m, src) => {
    const js = readFileSync(join(distDir, src.replace(/^\.\//, "")), "utf8")
      .replace(/<\/script/g, "<\\/script");
    return `<script type="module">\n${js}\n</script>`;
  },
);
// Retirer les modulepreload éventuels (tout est inliné).
html = html.replace(/<link[^>]*rel="modulepreload"[^>]*>/g, "");

// Logo (favicon) en data-URI : aucun /logo.svg résiduel en file://.
const logoSvg = readFileSync(join(root, "public", "logo.svg"));
const logoData = `data:image/svg+xml;base64,${logoSvg.toString("base64")}`;
html = html.replace(
  /<link rel="icon"[^>]*>/,
  `<link rel="icon" type="image/svg+xml" href="${logoData}" />`,
);

// apple-touch-icon PNG 180x180 depuis resources/icon.png.b64.
let touchIconData = null;
try {
  const iconPng = Buffer.from(
    readFileSync(join(root, "resources", "icon.png.b64"), "utf8").replace(/\s/g, ""),
    "base64",
  );
  const tmpIn = join(distDir, ".touch-icon-in.png");
  const tmpOut = join(distDir, ".touch-icon-180.png");
  writeFileSync(tmpIn, iconPng);
  try {
    execFileSync("ffmpeg", ["-y", "-v", "error", "-i", tmpIn, "-vf", "scale=180:180", tmpOut]);
    touchIconData = `data:image/png;base64,${readFileSync(tmpOut).toString("base64")}`;
  } catch {
    // Pas de ffmpeg : icône d'origine (1024) en data-URI, iOS la réduit.
    touchIconData = `data:image/png;base64,${iconPng.toString("base64")}`;
  }
} catch {
  touchIconData = logoData;
}
html = html.replace(
  /<link rel="apple-touch-icon"[^>]*>/,
  `<link rel="apple-touch-icon" sizes="180x180" href="${touchIconData}" />`,
);

mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, html);

// Vérifications de sortie (échec bruyant plutôt que fichier cassé).
const problems = [];
if (/(?:src|href)="\//.test(html)) problems.push('src="/ ou href="/ résiduel');
if (!html.includes("فهرس السور")) problems.push("marqueur فهرس السور absent");
if (!html.includes("apple-mobile-web-app-capable")) problems.push("meta iOS absente");
const sizeKo = Math.round(Buffer.byteLength(html) / 1024);
console.log(`[rifq] web fichier unique : ${outFile} (${sizeKo} Ko)`);
console.log(`[rifq] import( dynamique résiduel : ${(html.match(/import\(/g) || []).length}`);
if (problems.length) {
  console.error("[rifq] PROBLÈMES :", problems.join(" ; "));
  process.exit(1);
}
if (!existsSync(outFile)) process.exit(1);
