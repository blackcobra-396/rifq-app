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
// Permissions garanties dans le manifeste généré :
// POST_NOTIFICATIONS (Android 13+), RECEIVE_BOOT_COMPLETED + WAKE_LOCK
// (reprogrammation après redémarrage par le plugin), SCHEDULE_EXACT_ALARM
// pour l'adhan à l'heure exacte (USE_EXACT_ALARM, réservée et risquée
// côté Play, n'est pas demandée : SCHEDULE_EXACT_ALARM suffit avec
// l'écran d'autorisation Android), ACCESS_COARSE/FINE_LOCATION pour le
// GPS (horaires + Qibla, @capacitor/geolocation) et VIBRATE pour les
// canaux de notification. REQUEST_IGNORE_BATTERY_OPTIMIZATIONS n'est pas
// demandée (inutilisée, risque Play) : l'utilisateur règle la batterie
// manuellement, comme expliqué dans les Réglages de l'application.
import { readFileSync as _rf, writeFileSync as _wf, existsSync as _ex } from "node:fs";
const manifest = join(process.cwd(), "android", "app", "src", "main", "AndroidManifest.xml");
if (_ex(manifest)) {
  let xml = _rf(manifest, "utf8");
  const perms = [
    "android.permission.POST_NOTIFICATIONS",
    "android.permission.RECEIVE_BOOT_COMPLETED",
    "android.permission.WAKE_LOCK",
    "android.permission.SCHEDULE_EXACT_ALARM",
    "android.permission.ACCESS_COARSE_LOCATION",
    "android.permission.ACCESS_FINE_LOCATION",
    "android.permission.VIBRATE",
  ];
  for (const risky of [
    "android.permission.USE_EXACT_ALARM",
    "android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS",
  ]) {
    xml = xml.replace(new RegExp(`\\s*<uses-permission[^>]*${risky.replace(/\\./g, "\\\\.")}[^>]*/>`, "g"), "");
  }
  for (const perm of perms) {
    if (!xml.includes(perm)) {
      xml = xml.replace("</manifest>", `    <uses-permission android:name="${perm}" />\n</manifest>`);
    }
  }
  _wf(manifest, xml);
  console.log("[rifq] permissions notifications/alarmes exactes appliquées au manifeste");
}
console.log("[rifq] icônes Android Rifq appliquées");
