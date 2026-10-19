import type { Point } from "../../types";
import type { MobileLayoutResult } from "../layout/mobileLayout";
import { renderArchipelagoIsland } from "./islandRenderer";
import { renderRhumbLines } from "./pirateArtRenderer";
import {
    renderCompassRose,
    renderSeaMonster,
    renderSeaWaves,
    renderDockedShip,
} from "./terrainRenderer";
import { pseudoRandom } from "../util/random";

/**
 * One <section> per island. Every panel is a window (viewBox) onto the SAME
 * global coordinate system and draws the same master route, so the red route
 * continues seamlessly from panel to panel. Only its own island is drawn.
 */
export function renderMobilePanels(
    layout: MobileLayoutResult,
    masterRouteD: string,
    currentDayKey: string,
    activeEventId: string | null,
): string {
    const { islands, slotWidth, totalWidth, totalHeight } = layout;
    const rhumb = renderRhumbLines({ x: totalWidth / 2, y: totalHeight / 2 });

    return islands
        .map((isl) => {
            const x0 = isl.center.x - slotWidth / 2;
            const isToday = isl.dayData.day === currentDayKey;
            const activeId = isToday ? activeEventId : null;

            // a few waves per slot (deterministic)
            const waves: Point[] = [0, 1, 2, 3].map((j) => ({
                x:
                    x0 +
                    30 +
                    pseudoRandom(isl.index * 11 + j) * (slotWidth - 60),
                y:
                    30 +
                    pseudoRandom(isl.index * 17 + j * 5 + 1) *
                        (totalHeight - 60),
            }));

            let ship = "";
            if (isToday) {
                const idx = activeId
                    ? isl.dayData.events.findIndex((e) => e.id === activeId)
                    : -1;
                ship = renderDockedShip(isl.eventPoints[idx] ?? isl.entryPoint);
            }

            const isFirst = isl.index === 0;
            const isLast = isl.index === islands.length - 1;

            return `
        <section class="island-panel" data-day="${isl.dayData.day}">
          <svg viewBox="${x0} 0 ${slotWidth} ${totalHeight}" preserveAspectRatio="xMidYMid meet"
               role="group" aria-label="${isl.dayData.label}">
            <g class="map-deko">${rhumb}</g>
            ${isFirst ? `<g class="map-deko">${renderCompassRose({ x: x0 + 62, y: 70 }, 0.65)}</g>` : ""}            <g class="map-deko">${renderSeaWaves(waves)}</g>
            ${isLast ? `<g class="map-deko">${renderSeaMonster({ x: totalWidth - 70, y: totalHeight - 70 })}</g>` : ""}

            <path class="map-bg" d="${masterRouteD}" fill="none" stroke="#a71d1d" stroke-width="4.5"
                  stroke-dasharray="12, 9" stroke-linecap="round" />

            ${renderArchipelagoIsland(isl, isToday, activeId, isLast, true)}
            ${ship}
          </svg>
        </section>`;
        })
        .join("");
}
