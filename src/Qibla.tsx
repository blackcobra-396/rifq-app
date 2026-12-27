import { useEffect, useRef, useState } from "react";
import { Compass, MapPin } from "lucide-react";
import { getCurrentPosition } from "./geolocation";
import type { Lang } from "./types";

// Boussole Qibla : direction de la Kaaba calculée depuis la position GPS
// ou la ville choisie (coordonnées via AlAdhan, déjà utilisé pour les
// horaires). Aucune librairie, aucun poids notable. Le cap du téléphone
// vient du capteur d'orientation quand il est disponible ; sinon l'angle
// exact depuis le nord est affiché pour se repérer autrement.
const KAABA = { lat: 21.422487, lon: 39.826206 };

export function qiblaBearing(lat: number, lon: number): number {
  const rad = Math.PI / 180;
  const dLon = (KAABA.lon - lon) * rad;
  const y = Math.sin(dLon);
  const x =
    Math.cos(lat * rad) * Math.tan(KAABA.lat * rad) -
    Math.sin(lat * rad) * Math.cos(dLon);
  return ((Math.atan2(y, x) / rad) + 360) % 360;
}

const L = {
  fr: {
    title: "Boussole Qibla",
    from: (place: string) => `Depuis ${place}`,
    angle: (a: number) => `Qibla à ${a.toFixed(0)}° depuis le nord`,
    turn: "Tourne lentement le téléphone jusqu'à ce que la Kaaba 🕋 soit en haut de la boussole.",
    aligned: "✓ Tu fais face à la Qibla",
    noSensor:
      "Capteur de boussole non disponible ici : l'angle ci-dessus est la direction exacte depuis le nord. Sur le téléphone, autorise le capteur si demandé.",
    calibrate:
      "Pour calibrer : bouge le téléphone en dessinant un 8, loin des aimants, voitures et objets métalliques. Tiens-le à plat.",
    useGps: "Utiliser ma position (GPS)",
    locating: "Localisation…",
    needPlace:
      "Indique ta ville dans les Réglages ou utilise le GPS pour calculer ta Qibla.",
    gpsFail: "GPS refusé ou indisponible. Écris ta ville dans les Réglages.",
    cityFail: "Ville introuvable pour la Qibla. Vérifie l'orthographe ou utilise le GPS.",
    heading: (h: number) => `Ton cap : ${h.toFixed(0)}°`,
    enableSensor: "Activer la boussole",
  },
  en: {
    title: "Qibla compass",
    from: (place: string) => `From ${place}`,
    angle: (a: number) => `Qibla at ${a.toFixed(0)}° from north`,
    turn: "Turn the phone slowly until the Kaaba 🕋 is at the top of the compass.",
    aligned: "✓ You are facing the Qibla",
    noSensor:
      "Compass sensor unavailable here: the angle above is the exact direction from north. On your phone, allow the sensor if asked.",
    calibrate:
      "To calibrate: wave the phone in a figure 8, away from magnets, cars and metal. Hold it flat.",
    useGps: "Use my location (GPS)",
    locating: "Locating…",
    needPlace: "Enter your city in Settings or use GPS to compute your Qibla.",
    gpsFail: "GPS denied or unavailable. Type your city in Settings.",
    cityFail: "City not found for Qibla. Check the spelling or use GPS.",
    heading: (h: number) => `Your heading: ${h.toFixed(0)}°`,
    enableSensor: "Enable the compass",
  },
  ar: {
    title: "بوصلة القبلة",
    from: (place: string) => `من ${place}`,
    angle: (a: number) => `القبلة على ${a.toFixed(0)}° من الشمال`,
    turn: "أدر الهاتف ببطء حتى تصبح الكعبة 🕋 في أعلى البوصلة.",
    aligned: "✓ أنت تواجه القبلة",
    noSensor:
      "حساس البوصلة غير متاح هنا: الزاوية أعلاه هي الاتجاه الدقيق من الشمال. في هاتفك، اسمح بالحساس إذا طُلب منك.",
    calibrate:
      "للمعايرة: حرّك الهاتف على شكل رقم 8، بعيداً عن المغناطيس والسيارات والمعادن، وأمسكه مستوياً.",
    useGps: "استعمال موقعي (GPS)",
    locating: "جارٍ تحديد الموقع…",
    needPlace: "أدخل مدينتك في الإعدادات أو استعمل GPS لحساب قبلتك.",
    gpsFail: "تم رفض GPS أو هو غير متاح. اكتب مدينتك في الإعدادات.",
    cityFail: "لم يتم العثور على المدينة. تحقق من الاسم أو استعمل GPS.",
    heading: (h: number) => `اتجاهك: ${h.toFixed(0)}°`,
    enableSensor: "تفعيل البوصلة",
  },
} as const;

export default function Qibla({
  lang,
  city,
  country,
  latitude,
  longitude,
  onPosition,
}: {
  lang: Lang;
  city: string;
  country: string;
  latitude: number | null;
  longitude: number | null;
  onPosition: (lat: number, lon: number) => void;
}) {
  const t = L[lang];
  const [pos, setPos] = useState<{ lat: number; lon: number; place: string } | null>(
    latitude != null && longitude != null && !city.trim()
      ? { lat: latitude, lon: longitude, place: "GPS" }
      : null,
  );
  const [heading, setHeading] = useState<number | null>(null);
  const [needsPermission, setNeedsPermission] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const listening = useRef(false);
  const handlerRef = useRef<((e: DeviceOrientationEvent) => void) | null>(null);
  const absoluteSeen = useRef(false);

  // Ville choisie : coordonnées via AlAdhan (même source que les horaires).
  useEffect(() => {
    if (!city.trim()) return;
    let cancelled = false;
    (async () => {
      try {
        const url = new URL("https://api.aladhan.com/v1/timingsByCity");
        url.searchParams.set("city", city.trim());
        url.searchParams.set("country", country.trim() || "France");
        const res = await fetch(url.toString());
        const json = await res.json();
        const meta = json?.data?.meta;
        if (!cancelled && meta && typeof meta.latitude === "number") {
          setPos({ lat: meta.latitude, lon: meta.longitude, place: city.trim() });
          setError("");
        } else if (!cancelled) setError(t.cityFail);
      } catch {
        if (!cancelled) setError(t.cityFail);
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city, country]);

  const startSensor = () => {
    if (listening.current) return;
    const handler = (e: DeviceOrientationEvent) => {
      const anyE = e as any;
      // Priorité au cap absolu (deviceorientationabsolute /
      // webkitCompassHeading iOS) : un événement relatif ne doit jamais
      // écraser un cap absolu déjà reçu, sinon l'aiguille saute.
      const isAbsolute =
        e.type === "deviceorientationabsolute" ||
        (e as any).absolute === true ||
        typeof anyE.webkitCompassHeading === "number";
      if (!isAbsolute && absoluteSeen.current) return;
      let h: number | null = null;
      if (typeof anyE.webkitCompassHeading === "number") h = anyE.webkitCompassHeading;
      else if (e.alpha != null) h = (360 - e.alpha) % 360;
      if (h != null && Number.isFinite(h)) {
        if (isAbsolute) absoluteSeen.current = true;
        setHeading(h);
      }
    };
    handlerRef.current = handler;
    window.addEventListener("deviceorientationabsolute" as any, handler as any);
    window.addEventListener("deviceorientation", handler);
    listening.current = true;
  };

  useEffect(() => {
    const DOE = (window as any).DeviceOrientationEvent;
    if (DOE && typeof DOE.requestPermission === "function") setNeedsPermission(true);
    else startSensor();
    return () => {
      // Retirer les écouteurs au démontage : sinon ils s'accumulent à
      // chaque visite de l'accueil et mettent à jour un composant mort.
      if (handlerRef.current) {
        window.removeEventListener("deviceorientationabsolute" as any, handlerRef.current as any);
        window.removeEventListener("deviceorientation", handlerRef.current);
        handlerRef.current = null;
      }
      listening.current = false;
      absoluteSeen.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const enableSensor = async () => {
    try {
      const DOE = (window as any).DeviceOrientationEvent;
      const res = await DOE.requestPermission();
      if (res === "granted") {
        setNeedsPermission(false);
        startSensor();
      }
    } catch { /* capteur refusé : angle statique affiché */ }
  };

  const useGps = async () => {
    setBusy(true);
    setError("");
    try {
      const p = await getCurrentPosition(15000);
      setPos({ lat: p.latitude, lon: p.longitude, place: "GPS" });
      onPosition(p.latitude, p.longitude);
    } catch {
      setError(t.gpsFail);
    } finally {
      setBusy(false);
    }
  };

  const bearing = pos ? qiblaBearing(pos.lat, pos.lon) : null;
  // Rotation de l'aiguille : direction Qibla relative au cap du téléphone.
  const needle = bearing != null ? bearing - (heading ?? 0) : 0;
  const diff =
    bearing != null && heading != null
      ? Math.abs(((bearing - heading + 540) % 360) - 180)
      : null;
  const aligned = diff != null && diff <= 4;

  return (
    <div className="soft-card qibla-card">
      <div className="card-title">
        <Compass size={18} />
        <strong>{t.title} 🕋</strong>
      </div>
      {bearing != null && pos ? (
        <>
          <p className="muted">
            {t.from(pos.place)} · {pos.lat.toFixed(3)}, {pos.lon.toFixed(3)} ·{" "}
            <strong className="qibla-angle">{t.angle(bearing)}</strong>
            {heading != null ? ` · ${t.heading(heading)}` : ""}
          </p>
          <div className={`qibla-dial${aligned ? " qibla-aligned" : ""}`} aria-label={t.angle(bearing)}>
            <span className="qibla-n">N</span>
            <span className="qibla-e">E</span>
            <span className="qibla-s">S</span>
            <span className="qibla-w">O</span>
            <div
              className="qibla-needle"
              style={{ transform: `translate(-50%,-100%) rotate(${needle}deg)` }}
            >
              <span className="qibla-kaaba">🕋</span>
            </div>
            <div className="qibla-center" />
          </div>
          <p className={aligned ? "success qibla-status" : "muted qibla-status"}>
            {aligned ? t.aligned : heading != null ? t.turn : t.noSensor}
          </p>
          {needsPermission && (
            <button className="primary-button" onClick={enableSensor}>
              <Compass size={16} /> {t.enableSensor}
            </button>
          )}
          <p className="muted">{t.calibrate}</p>
        </>
      ) : (
        <p className="muted">{t.needPlace}</p>
      )}
      {error && <p className="notice">{error}</p>}
      <button className="primary-button secondary-button" onClick={useGps} disabled={busy}>
        <MapPin size={16} /> {busy ? t.locating : t.useGps}
      </button>
    </div>
  );
}
