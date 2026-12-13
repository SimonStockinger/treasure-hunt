import type { Point } from "../types";
import type { MapView, ScrollContainment } from "./types";
import { layoutStrip, type StripAxis, type StripLayout } from "../engine/layout/stripLayout";
import { renderIsland } from "../engine/rendering/islandRenderer";
import { renderRhumbLines } from "../engine/rendering/pirateArtRenderer";
import {
    renderCompassRose,
    renderSeaMonster,
    renderSeaWaves,
    renderDockedShip,
    renderShip,
} from "../engine/rendering/terrainRenderer";
import { flagshipPosition, renderRoute } from "../engine/rendering/mapChrome";
import { pseudoRandom } from "../engine/util/random";
import { mountFrame, revealDay } from "./frame";

/** SVG units that should fit on screen at scale 1 (x axis). */
const X_VISIBLE_UNITS = 360;
const X_MIN_SCALE = 0.7;
const X_MAX_SCALE = 1.3;

/**
 * One continuous map of compact islands; the parchment is a cheap tiled
 * CSS background and invisible .snap-point elements give one snap target
 * per island.
 *
 * x = "scroll-x" (horizontal, size driven by --scale)
 * y = narrow "scroll-y" (vertical, scaled to the container width)
 */
export function createStripView(axis: StripAxis, scroll: ScrollContainment): MapView {
    const contained = axis === "x" || scroll === "contained";

    return {
        render(frame, scene, opts) {
            const layout = layoutStrip(scene.week, axis);
            const classes = ["is-strip", `is-strip-${axis}`];
            if (contained) classes.push("is-contained");

            // the scale is part of the markup, so a restored scroll offset is not clamped
            const scale = axis === "x" ? xScale(frame) : 1;
            const html = renderTrack(layout, scene.todayKey, scene.activeEventId, scale);
            const viewport = mountFrame(frame, classes, html);
            if (opts.revealToday && contained) revealDay(viewport, scene.todayKey, axis);
        },

        resize(frame) {
            if (axis !== "x") return; // y scales with the container width via CSS
            const track = frame.querySelector<HTMLElement>(".strip-track");
            if (!track) return;
            track.style.setProperty("--scale", xScale(frame).toFixed(3));
        },
    };
}

/** SVG unit -> px factor of the horizontal strip for the current frame width. */
function xScale(frame: HTMLElement): number {
    const width = frame.clientWidth || window.innerWidth;
    return Math.min(X_MAX_SCALE, Math.max(X_MIN_SCALE, (width - 8) / X_VISIBLE_UNITS));
}

function renderTrack(
    layout: StripLayout,
    todayKey: string,
    activeEventId: string | null,
    scale: number,
): string {
    const { axis, islands, totalWidth: W, totalHeight: H, route, slots, gaps } = layout;
    const length = axis === "x" ? W : H;

    // a few waves in every sea gap (deterministic)
    const waves: Point[] = gaps.flatMap((g, k) =>
        [0, 1, 2].map((j) => {
            const along = (pseudoRandom(k * 7 + j) - 0.5) * 50;
            const r = pseudoRandom(k * 13 + j * 5 + 1);
            return axis === "x"
                ? { x: g.x + along, y: 30 + r * (H - 60) }
                : { x: 30 + r * (W - 60), y: g.y + along };
        }),
    );

    // rhumb lines from every second gap between islands (more gets cluttered)
    const rhumb = [1, 3, 5]
        .filter((k) => k < islands.length)
        .map((k) => renderRhumbLines(gaps[k]))
        .join("");

    const deco =
        axis === "x"
            ? {
                  compass: { x: 70, y: 80 },
                  monster: { x: W - 75, y: H - 70 },
                  ship: { x: W - 85, y: 95 },
              }
            : {
                  compass: { x: W - 70, y: 75 },
                  monster: { x: 90, y: H - 60 },
                  ship: { x: W - 85, y: H - 75 },
              };

    const shipPos = flagshipPosition(islands, todayKey, activeEventId);

    const islandsSvg = islands
        .map((isl) =>
            renderIsland(isl, {
                isToday: isl.dayData.day === todayKey,
                activeEventId,
                isLast: isl.index === islands.length - 1,
                compact: true,
            }),
        )
        .join("");

    const pct = (n: number) => `${((n / length) * 100).toFixed(4)}%`;
    const snapPoints = slots
        .map(
            (s) =>
                `<div class="snap-point" data-day="${s.day}" style="--slot-start:${pct(s.start)};--slot-size:${pct(s.size)}"></div>`,
        )
        .join("");

    return `
    <div class="strip-track" style="--map-w:${W};--map-h:${H};--scale:${scale.toFixed(3)}">
      <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMinYMin meet" role="group" aria-label="Wochenkarte">
        <g class="map-deko">${rhumb}</g>
        <g class="map-deko">${renderCompassRose(deco.compass)}</g>
        <g class="map-deko">${renderSeaWaves(waves)}</g>
        <g class="map-deko">${renderSeaMonster(deco.monster)}</g>
        <g class="map-deko">${renderShip(deco.ship)}</g>

        ${renderRoute(route)}

        ${islandsSvg}
        ${shipPos ? renderDockedShip(shipPos, undefined, { width: 56, height: 56 }) : ""}
      </svg>
      ${snapPoints}
    </div>`;
}
