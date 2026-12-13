import type { Island, Point } from "../../types";

/** The red dashed sea route. */
export function renderRoute(d: string): string {
    return `<path class="map-bg" d="${d}" fill="none" stroke="#a71d1d" stroke-width="4.5"
          stroke-dasharray="12, 9" stroke-linecap="round" />`;
}

/** SVG parchment (grain filter + vignette). Used by the single-canvas views. */
export function renderParchment(width: number, height: number): string {
    return `
        <defs>
          <radialGradient id="vignette" cx="50%" cy="50%" r="50%">
            <stop offset="65%" stop-color="#ebd8b5" stop-opacity="0" />
            <stop offset="100%" stop-color="#462c19" stop-opacity="0.5" />
          </radialGradient>
          <filter id="paper-grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="4" result="noise" />
            <feDiffuseLighting in="noise" lighting-color="#eedcba" surfaceScale="2.8" result="light">
              <feDistantLight azimuth="60" elevation="65" />
            </feDiffuseLighting>
            <feBlend mode="multiply" in="SourceGraphic" in2="light" />
          </filter>
        </defs>
        <rect class="map-bg" width="${width}" height="${height}" fill="#eedcba" filter="url(#paper-grain)" />
        <rect class="map-bg" width="${width}" height="${height}" fill="url(#vignette)" style="mix-blend-mode: multiply;" />`;
}

/**
 * Where the flagship docks: at today's active event, else at the island entry.
 * null if today has no island (cannot happen with a normalized week).
 */
export function flagshipPosition(
    islands: Island[],
    todayKey: string,
    activeEventId: string | null,
): Point | null {
    const today = islands.find((isl) => isl.dayData.day === todayKey);
    if (!today) return null;
    const idx = activeEventId
        ? today.dayData.events.findIndex((e) => e.id === activeEventId)
        : -1;
    return today.eventPoints[idx] ?? today.entryPoint;
}
