export interface PlatformInfo {
  isIos: boolean;
  isAndroid: boolean;
  isMac: boolean;
  isWindows: boolean;
  isChromeOnIos: boolean;
  isSafariOnIos: boolean;
  isBluefy: boolean;
  isStandalonePwa: boolean;
  isSecureContext: boolean;
  hasBluetooth: boolean;
  hasSerial: boolean;
  browserLabel: string;
  osLabel: string;
}

export const CAR_BUDDY_ORIGIN = "https://car-buddy.anchit-tandon.com";
export const BLUEFY_APP_STORE_URL =
  "https://apps.apple.com/app/bluefy-web-ble-browser/id1492822055";
export const WEBBLE_APP_STORE_URL =
  "https://apps.apple.com/app/webble/id1193531073";

export function getBluefyDeepLink(path = "/scan/"): string {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `bluefy://open?url=${encodeURIComponent(`${CAR_BUDDY_ORIGIN}${cleanPath}`)}`;
}

export function detectPlatform(): PlatformInfo {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return {
      isIos: false,
      isAndroid: false,
      isMac: false,
      isWindows: false,
      isChromeOnIos: false,
      isSafariOnIos: false,
      isBluefy: false,
      isStandalonePwa: false,
      isSecureContext: true,
      hasBluetooth: false,
      hasSerial: false,
      browserLabel: "Browser",
      osLabel: "Unknown",
    };
  }

  const ua = navigator.userAgent || "";
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const isMac = !isIos && /Macintosh|Mac OS X/i.test(ua);
  const isWindows = /Windows/i.test(ua);

  const hasBluetooth = "bluetooth" in navigator;
  const hasSerial = "serial" in navigator;
  const isChromeOnIos = isIos && /CriOS/i.test(ua);
  const isFirefoxOnIos = isIos && /FxiOS/i.test(ua);
  const isEdgeOnIos = isIos && /EdgiOS/i.test(ua);
  const isBluefy = isIos && (/Bluefy/i.test(ua) || hasBluetooth);
  const isSafariOnIos =
    isIos &&
    !isChromeOnIos &&
    !isFirefoxOnIos &&
    !isEdgeOnIos &&
    !isBluefy &&
    /Safari/i.test(ua);

  const isStandalonePwa =
    window.matchMedia?.("(display-mode: standalone)").matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone);

  let browserLabel = "Web Browser";
  if (isBluefy) browserLabel = "Bluefy BLE Browser (iOS)";
  else if (isChromeOnIos) browserLabel = "Chrome on iOS (WebKit)";
  else if (isEdgeOnIos) browserLabel = "Edge on iOS (WebKit)";
  else if (isFirefoxOnIos) browserLabel = "Firefox on iOS (WebKit)";
  else if (isSafariOnIos) browserLabel = "Safari on iOS";
  else if (/Edg\//i.test(ua)) browserLabel = "Microsoft Edge";
  else if (/Chrome|Chromium/i.test(ua)) browserLabel = "Google Chrome";
  else if (/Firefox/i.test(ua)) browserLabel = "Mozilla Firefox";
  else if (/Safari/i.test(ua)) browserLabel = "Safari";

  const osLabel = isIos
    ? "iOS / iPadOS"
    : isAndroid
    ? "Android"
    : isMac
    ? "macOS"
    : isWindows
    ? "Windows"
    : "Linux / Desktop";

  return {
    isIos,
    isAndroid,
    isMac,
    isWindows,
    isChromeOnIos,
    isSafariOnIos,
    isBluefy,
    isStandalonePwa,
    isSecureContext: window.isSecureContext,
    hasBluetooth,
    hasSerial,
    browserLabel,
    osLabel,
  };
}
