// Position GPS unifiée.
// - Android natif (Capacitor) : plugin @capacitor/geolocation, avec demande
//   de permission explicite (ACCESS_COARSE/FINE_LOCATION dans le manifeste).
// - Web (Safari iPhone, navigateur) : navigator.geolocation directement.
//   Geolocation.requestPermissions() du plugin lève « Not implemented on
//   web » et cassait le GPS web : ne jamais l'appeler hors natif.
import { Capacitor } from "@capacitor/core";
import { Geolocation } from "@capacitor/geolocation";

export interface GeoPosition {
  latitude: number;
  longitude: number;
}

export async function getCurrentPosition(timeoutMs = 15000): Promise<GeoPosition> {
  if (Capacitor.isNativePlatform()) {
    const permission = await Geolocation.requestPermissions();
    if (permission.location !== "granted" && permission.coarseLocation !== "granted") {
      throw new Error("GEO_DENIED");
    }
    const position = await Geolocation.getCurrentPosition({ timeout: timeoutMs });
    return { latitude: position.coords.latitude, longitude: position.coords.longitude };
  }
  if (!("geolocation" in navigator)) throw new Error("GEO_UNAVAILABLE");
  return new Promise<GeoPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({ latitude: position.coords.latitude, longitude: position.coords.longitude }),
      (error) => reject(error),
      { timeout: timeoutMs, maximumAge: 60000 },
    );
  });
}
