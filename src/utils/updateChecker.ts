export const APP_VERSION = '1.0.3';

export const GITHUB_RELEASES_LATEST_URL =
  'https://api.github.com/repos/bryanceronai-ui/comite-ujieres/releases/latest';

export interface AppUpdateInfo {
  version: string;
  downloadUrl: string;
  releaseUrl: string;
  body: string;
}

export interface UpdateCheckResult {
  status: 'up-to-date' | 'update-available' | 'offline' | 'error';
  updateInfo: AppUpdateInfo | null;
  latestKnownVersion: string;
  checkedAt: string;
  detail: string;
}

interface GitHubReleaseAsset {
  browser_download_url?: unknown;
}

interface GitHubReleaseResponse {
  tag_name?: unknown;
  html_url?: unknown;
  body?: unknown;
  draft?: unknown;
  prerelease?: unknown;
  assets?: GitHubReleaseAsset[];
}

export function cleanVersionTag(tag: string): string {
  return tag.trim().replace(/^v/i, '');
}

function parseSemver(version: string): { nums: number[]; pre: string } | null {
  const cleaned = cleanVersionTag(version).split('+')[0].trim();
  if (!cleaned) return null;

  const dashIndex = cleaned.indexOf('-');
  const core = dashIndex >= 0 ? cleaned.slice(0, dashIndex) : cleaned;
  const pre = dashIndex >= 0 ? cleaned.slice(dashIndex + 1) : '';

  const parts = core.split('.');
  if (parts.length === 0 || parts.some((p) => !/^\d+$/.test(p))) {
    return null;
  }

  return {
    nums: parts.map((p) => parseInt(p, 10)),
    pre,
  };
}

export function isVersionNewer(remoteVersion: string, currentVersion: string): boolean {
  const remote = parseSemver(remoteVersion);
  const current = parseSemver(currentVersion);
  if (!remote || !current) return false;

  const maxLen = Math.max(remote.nums.length, current.nums.length);
  for (let i = 0; i < maxLen; i += 1) {
    const r = remote.nums[i] ?? 0;
    const c = current.nums[i] ?? 0;
    if (r > c) return true;
    if (r < c) return false;
  }

  // Same core numbers: stable release is newer than a prerelease
  if (current.pre && !remote.pre) return true;
  return false;
}

function getSafeHttpsUrl(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) return null;
  try {
    const parsed = new URL(value.trim());
    if (parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export async function checkLatestReleaseStatus(
  signal?: AbortSignal
): Promise<UpdateCheckResult> {
  const checkedAt = new Date().toISOString();

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      status: 'offline',
      updateInfo: null,
      latestKnownVersion: APP_VERSION,
      checkedAt,
      detail: 'Sin conexión a internet en este momento.',
    };
  }

  try {
    const res = await fetch(GITHUB_RELEASES_LATEST_URL, {
      method: 'GET',
      headers: {
        Accept: 'application/vnd.github+json',
      },
      cache: 'no-store',
      signal,
    });

    if (res.status === 404) {
      return {
        status: 'up-to-date',
        updateInfo: null,
        latestKnownVersion: APP_VERSION,
        checkedAt,
        detail: 'No hay una versión superior publicada en el repositorio.',
      };
    }

    if (!res.ok) {
      return {
        status: 'error',
        updateInfo: null,
        latestKnownVersion: APP_VERSION,
        checkedAt,
        detail: `No se pudo consultar el servidor de versiones (código ${res.status}).`,
      };
    }

    const data = (await res.json()) as GitHubReleaseResponse;
    if (data.draft || data.prerelease || typeof data.tag_name !== 'string') {
      return {
        status: 'up-to-date',
        updateInfo: null,
        latestKnownVersion: APP_VERSION,
        checkedAt,
        detail: 'La versión instalada corresponde a la última versión estable.',
      };
    }

    const cleanTag = cleanVersionTag(data.tag_name);
    if (!isVersionNewer(cleanTag, APP_VERSION)) {
      return {
        status: 'up-to-date',
        updateInfo: null,
        latestKnownVersion: cleanTag || APP_VERSION,
        checkedAt,
        detail: `Tienes instalada la última versión disponible (${APP_VERSION}).`,
      };
    }

    const firstAssetUrl =
      Array.isArray(data.assets) && data.assets.length > 0
        ? getSafeHttpsUrl(data.assets[0]?.browser_download_url)
        : null;
    const htmlUrl = getSafeHttpsUrl(data.html_url);
    const downloadUrl = firstAssetUrl || htmlUrl;
    if (!downloadUrl) {
      return {
        status: 'up-to-date',
        updateInfo: null,
        latestKnownVersion: APP_VERSION,
        checkedAt,
        detail: 'No hay paquete de descarga válido para la nueva versión.',
      };
    }

    const info: AppUpdateInfo = {
      version: cleanTag,
      downloadUrl,
      releaseUrl: htmlUrl || downloadUrl,
      body: typeof data.body === 'string' ? data.body.trim() : '',
    };

    return {
      status: 'update-available',
      updateInfo: info,
      latestKnownVersion: cleanTag,
      checkedAt,
      detail: `Se encontró la versión ${cleanTag} disponible para instalar.`,
    };
  } catch {
    return {
      status: typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'error',
      updateInfo: null,
      latestKnownVersion: APP_VERSION,
      checkedAt,
      detail: 'No se pudo contactar con el servidor de actualizaciones.',
    };
  }
}

export async function checkLatestRelease(signal?: AbortSignal): Promise<AppUpdateInfo | null> {
  const result = await checkLatestReleaseStatus(signal);
  return result.updateInfo;
}
