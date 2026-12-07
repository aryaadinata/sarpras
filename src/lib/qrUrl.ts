/**
 * Resolusi URL dasar QR Code Inventaris / Sarpras secara otomatis:
 * - Jika dibuka pada domain produksi / IP server (bukan localhost) dan pengaturan
 *   `qr_base_url` masih kosong atau masih berisi `localhost` / `127.0.0.1`,
 *   otomatis menggunakan `window.location.origin` (domain deploy aktif).
 * - Jika Admin sudah mengisi domain produksi kustom pada menu Pengaturan,
 *   domain kustom tersebut tetap diprioritaskan.
 */
export function resolveQrBaseUrl(configuredUrl?: string | null): string {
  const cleanConfigured = (configuredUrl || "").trim().replace(/\/+$/, "");
  const isConfiguredLocal =
    !cleanConfigured ||
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(cleanConfigured);

  if (typeof window !== "undefined" && window.location?.origin) {
    const currentOrigin = window.location.origin.replace(/\/+$/, "");
    const isCurrentLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(currentOrigin);

    if (!isCurrentLocal && isConfiguredLocal) {
      return currentOrigin;
    }
    if (!cleanConfigured) {
      return currentOrigin;
    }
  }

  return cleanConfigured || "http://localhost:3003";
}
