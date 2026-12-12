export interface DetectedLocationResult {
  ok: boolean;
  lat?: number;
  lng?: number;
  locality?: string;
  reference?: string;
  address?: string;
  message: string;
}

/**
 * Best-effort device geolocation with full offline resilience.
 * Never throws or blocks manual editing/saving if permission is denied,
 * signal is absent, or device is offline.
 */
export async function detectDeviceLocation(lang = 'es'): Promise<DetectedLocationResult> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return {
      ok: false,
      message: 'Geolocalización no disponible en este dispositivo. Escribe la ubicación manualmente.',
    };
  }

  const position = await new Promise<GeolocationPosition | null>((resolve) => {
    try {
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve(pos),
        () => resolve(null),
        {
          enableHighAccuracy: true,
          timeout: 7000,
          maximumAge: 60000,
        }
      );
    } catch {
      resolve(null);
    }
  });

  if (!position) {
    return {
      ok: false,
      message:
        'No se pudo detectar automáticamente (sin permiso o sin señal). Puedes rellenar la zona y referencia manualmente.',
    };
  }

  const lat = Number(position.coords.latitude.toFixed(5));
  const lng = Number(position.coords.longitude.toFixed(5));
  const gpsLabel = `GPS: ${lat}, ${lng}`;

  // Optional reverse lookup ONLY if device reports online; times out cleanly at 2.5s
  if (typeof navigator !== 'undefined' && navigator.onLine) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 2500);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
          lat
        )}&lon=${encodeURIComponent(lng)}&accept-language=${encodeURIComponent(lang)}`,
        { signal: controller.signal }
      );
      if (res.ok) {
        const data = (await res.json()) as {
          address?: {
            suburb?: string;
            neighbourhood?: string;
            quarter?: string;
            city_district?: string;
            city?: string;
            town?: string;
            village?: string;
            municipality?: string;
            road?: string;
            house_number?: string;
          };
        };
        const addr = data.address;
        if (addr) {
          const locality =
            addr.suburb ||
            addr.neighbourhood ||
            addr.quarter ||
            addr.city_district ||
            addr.town ||
            addr.city ||
            addr.village ||
            addr.municipality ||
            '';
          const roadLine = [addr.road, addr.house_number].filter(Boolean).join(' ');
          const cityPart = addr.city || addr.town || addr.village || '';
          const fullAddress = [roadLine, locality, cityPart]
            .filter((part, idx, arr) => Boolean(part) && arr.indexOf(part) === idx)
            .join(', ');

          window.clearTimeout(timer);
          return {
            ok: true,
            lat,
            lng,
            locality: locality || cityPart || undefined,
            reference: roadLine ? `${roadLine} (${gpsLabel})` : gpsLabel,
            address: fullAddress || undefined,
            message: locality
              ? `Ubicación detectada: ${locality}`
              : `Coordenadas detectadas (${gpsLabel})`,
          };
        }
      }
    } catch {
      // Offline or blocked: seamlessly fall back to local GPS coordinates below
    } finally {
      window.clearTimeout(timer);
    }
  }

  return {
    ok: true,
    lat,
    lng,
    reference: gpsLabel,
    message: `Coordenadas guardadas (${gpsLabel}). Puedes añadir zona o barrio manualmente.`,
  };
}
