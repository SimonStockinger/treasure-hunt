import type { Point, Island } from "../../types";
import { renderTerrainFeature, renderSvgAsset } from "./terrainRenderer";
import { getIslandConfig } from "../data_generation/islandGenerator";
import {
    generateCoastline,
    generateCompactCoastline,
    islandSeed,
    SAND_EXPAND,
} from "./islandShape";
import { renderEventStation, renderCompactEventStation } from "./eventStations";
import { esc } from "../util/escape";

import hookSvg from "../../assets/environment/island/hook-svgrepo-com.svg";
import treasureMapSvg from "../../assets/environment/island/treasure-map-svgrepo-com.svg";
import deadPirateSvg from "../../assets/environment/island/dead-pirate-svgrepo-com.svg";
import jollyRogerSvg from "../../assets/environment/island/jolly-roger-piracy-svgrepo-com.svg";
import parrotSvg from "../../assets/environment/island/parrot-svgrepo-com.svg";
import rumSvg from "../../assets/environment/island/rum-svgrepo-com.svg";
import bottleSvg from "../../assets/environment/island_and_sea/message-in-a-bottle-svgrepo-com.svg";

// One unique atmospheric asset per island index — zero repetition across the map.
// (No treasure chest: the last island already shows it as its landmark.)
const ISLAND_VIGNETTES = [
    { svg: parrotSvg, size: 24 },
    { svg: treasureMapSvg, size: 26 },
    { svg: rumSvg, size: 22 },
    { svg: jollyRogerSvg, size: 28 },
    { svg: hookSvg, size: 22 },
    { svg: deadPirateSvg, size: 28 },
    { svg: bottleSvg, size: 28 },
];

export interface IslandRenderOptions {
    isToday: boolean;
    /** Only relevant when isToday. */
    activeEventId: string | null;
    isLast: boolean;
    /**
     * true = strip views: boxy coastline, single-column compact cards,
     * decorations in the free corners. Requires island.cards.
     */
    compact: boolean;
}

/** Renders one island: coastline, banner, decorations, footpath and event stations. */
export function renderIsland(island: Island, opts: IslandRenderOptions): string {
    const { dayData, index, center, radiusX, radiusY, eventPoints } = island;
    const { isToday, isLast, compact } = opts;
    const activeEventId = isToday ? opts.activeEventId : null;
    const seed = islandSeed(index);
    const config = getIslandConfig(dayData, isLast, index);

    const coast = compact ? generateCompactCoastline : generateCoastline;
    const reefRing = coast(center, radiusX, radiusY, seed, compact ? 12 : 30);
    const sandCoast = coast(center, radiusX, radiusY, seed, compact ? 6 : SAND_EXPAND);
    const land = coast(center, radiusX, radiusY, seed, 0);

    const vignette = ISLAND_VIGNETTES[index % ISLAND_VIGNETTES.length];

    // Full cards alternate right/left, so the decorations go into the corners
    // that alternate with the island parity. Compact cards form one column
    // right of the pins with free land above and below it.
    const sideSign = index % 2 === 0 ? -1 : 1;
    const vignettePos: Point = compact
        ? { x: center.x + radiusX * 0.78, y: center.y + radiusY - 30 }
        : { x: center.x + sideSign * radiusX * 0.48, y: center.y - radiusY * 0.42 };
    const terrainPos: Point = compact
        ? { x: center.x + radiusX * 0.8, y: center.y - radiusY + 26 }
        : { x: center.x - sideSign * radiusX * 0.45, y: center.y + radiusY * 0.38 };

    const stations = dayData.events
        .map((event, eIdx) => {
            const pt = eventPoints[eIdx] ?? center;
            const isActive = event.id === activeEventId;
            const metrics = island.cards?.[eIdx];
            return compact && metrics
                ? renderCompactEventStation(event, pt, metrics, isActive, dayData.day)
                : renderEventStation(event, pt, isActive, dayData.day, eIdx);
        })
        .join("");

    return `
    <g class="island-group ${isToday ? "active-today" : ""}" data-day="${esc(dayData.day)}">
      <!-- Coastlines & Land -->
      <path d="${reefRing}" fill="none" stroke="#6d4c32" stroke-width="1.6" stroke-dasharray="4,4" opacity="0.35" />
      <path d="${sandCoast}" fill="${config.beachColor}" stroke="#5d4037" stroke-width="1.8" opacity="0.8" />
      <path d="${land}" fill="${config.landColor}" stroke="#3e2723" stroke-width="${isToday ? "3.6" : "2.4"}" />

      <!-- Island Vignette -->
      ${renderSvgAsset(vignette.svg, vignettePos, vignette.size, (seed % 20) - 10, 1)}

      <!-- Island Banner -->
      <g transform="translate(${center.x}, ${center.y - radiusY - 20})">
        <path d="M -105 -18 L 105 -18 L 88 18 L -88 18 Z" fill="${isToday ? "#8b261b" : "#2d1c13"}" stroke="#1a0f0a" stroke-width="2.2" />
        <text x="0" y="7" text-anchor="middle" font-size="15" font-weight="900" fill="#f4ebd9" letter-spacing="1.8">
          ${esc(dayData.label.toUpperCase())}
        </text>
      </g>

      <!-- Terrain Landmark (volcano / fortress / trees) -->
      <g transform="translate(${terrainPos.x}, ${terrainPos.y})">
        ${renderTerrainFeature({ x: 0, y: 0 }, config.terrain)}
      </g>

      <!-- Inland Footpath -->
      <path class="map-bg" d="${island.inlandPath}" fill="none" stroke="#3a3335" stroke-width="3" stroke-dasharray="8, 12" stroke-linecap="round" />

      <!-- Event Stations -->
      ${stations}
    </g>
  `;
}
