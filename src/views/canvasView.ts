import type { MapOrientation, Point } from "../types";
import type { MapView, ScrollContainment } from "./types";
import { layoutArchipelago } from "../engine/layout/archipelagoLayout";
import { renderIsland } from "../engine/rendering/islandRenderer";
import { renderRhumbLines } from "../engine/rendering/pirateArtRenderer";
import {
    renderCompassRose,
    renderSeaMonster,
    renderSeaWaves,
    renderDockedShip,
    renderShip,
} from "../engine/rendering/terrainRenderer";
import { flagshipPosition, renderParchment, renderRoute } from "../engine/rendering/mapChrome";
import { mountFrame, revealDay } from "./frame";

/**
 * The organic archipelago on a single SVG, scaled to the container width.
 * horizontal = "map" (landscape), vertical = wide "scroll-y".
 */
export function createCanvasView(
    orientation: MapOrientation,
    scroll: ScrollContainment,
): MapView {
    return {
        render(frame, scene, opts) {
            const { islands, totalWidth: W, totalHeight: H, route } =
                layoutArchipelago(scene.week, orientation);

            const wavePoints: Point[] =
                orientation === "horizontal"
                    ? [
                          { x: 300, y: 120 },
                          { x: 900, y: 150 },
                          { x: 1400, y: 100 },
                          { x: 600, y: H - 80 },
                          { x: 1200, y: H - 100 },
                      ]
                    : [
                          { x: 120, y: 100 },
                          { x: 880, y: 150 },
                          { x: 100, y: H * 0.5 },
                          { x: 900, y: H - 120 },
                      ];

            // hard-coded offset is negative on narrow canvases; only draw when inside the map
            const decoShipX = W - 1900;
            const decoShip =
                decoShipX > 0
                    ? `<g class="map-deko">${renderShip({ x: decoShipX, y: H - 180 })}</g>`
                    : "";

            const shipPos = flagshipPosition(islands, scene.todayKey, scene.activeEventId);

            const svg = `
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="group" aria-label="Wochenkarte">
        ${renderParchment(W, H)}

        <g class="map-deko">${renderRhumbLines({ x: W / 2, y: H / 2 })}</g>
        <g class="map-deko">${renderCompassRose({ x: W - 90, y: 85 })}</g>
        <g class="map-deko">${renderSeaWaves(wavePoints)}</g>
        <g class="map-deko">${renderSeaMonster({ x: W - 140, y: H - 140 })}</g>
        ${decoShip}

        ${renderRoute(route)}

        ${islands
            .map((isl) =>
                renderIsland(isl, {
                    isToday: isl.dayData.day === scene.todayKey,
                    activeEventId: scene.activeEventId,
                    isLast: isl.index === islands.length - 1,
                    compact: false,
                }),
            )
            .join("")}

        ${shipPos ? renderDockedShip(shipPos) : ""}
      </svg>`;

            const classes = ["is-canvas", `is-${orientation}`];
            if (orientation === "vertical" && scroll === "contained") {
                classes.push("is-contained");
            }
            const viewport = mountFrame(frame, classes, svg);
            if (opts.revealToday && classes.includes("is-contained")) {
                revealDay(viewport, scene.todayKey, "y");
            }
        },
    };
}
