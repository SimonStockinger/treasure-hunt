import type { DayData, Point, Island } from "../../types";
import { posPseudoRandom } from "../util/random";

const WEEK_KEYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"] as const;

/** Width of one island "slot" = the visible window of one snap panel (SVG units). */
export const SLOT_WIDTH = 450;
const ZIGZAG = 50; // islands alternate up/down by this much -> winding sea route
const VERTICAL_MARGIN = 90; // room for banner, reef and the sea route's bulge

export interface MobileLayoutResult {
    islands: Island[];
    slotWidth: number;
    totalWidth: number;
    totalHeight: number;
}

/**
 * Same idea as layoutArchipelago(..., "horizontal"): islands along a main axis,
 * radii derived from the event count, pins on a vertical wave line through the
 * island. Difference: every island gets a fixed-width slot, so one slot fits
 * one phone panel.
 */
export function layoutMobileArchipelago(days: DayData[]): MobileLayoutResult {
    const prepared = WEEK_KEYS.map((key) => {
        const dayData: DayData = days.find((d) => d.day === key) ?? {
            day: key,
            label: key,
            events: [],
        };
        const eventCount = Math.max(dayData.events.length, 1);
        const hasMain = dayData.events.some((e) => e.isMainEvent);
        return {
            dayData,
            radiusX: 160 + (hasMain ? 12 : 0), // wide enough that the cards sit on the land
            radiusY: 140 + eventCount * 18 + (hasMain ? 20 : 0),
        };
    });

    const maxRy = Math.max(...prepared.map((p) => p.radiusY));
    const totalHeight = Math.ceil(2 * (maxRy + ZIGZAG + VERTICAL_MARGIN));
    const totalWidth = prepared.length * SLOT_WIDTH;

    const islands: Island[] = prepared.map((p, index) => {
        const isTop = index % 2 === 0;
        const center: Point = {
            x: index * SLOT_WIDTH + SLOT_WIDTH / 2,
            y: totalHeight / 2 + (isTop ? -ZIGZAG : ZIGZAG),
        };

        const eventPoints = createEventPoints(
            p.dayData,
            center,
            p.radiusY,
            index,
        );

        const offsetY = (isTop ? 1 : -1) * p.radiusY * 0.6;
        const defaults = {
            entryPoint: {
                x: center.x - p.radiusX * 0.6,
                y: center.y + offsetY,
            },
            exitPoint: { x: center.x + p.radiusX * 0.6, y: center.y + offsetY },
        };
        const first = eventPoints[0];
        const last = eventPoints[eventPoints.length - 1];

        return {
            dayData: p.dayData,
            index,
            center,
            radiusX: p.radiusX,
            radiusY: p.radiusY,
            entryPoint: first
                ? { x: first.x, y: first.y }
                : defaults.entryPoint,
            exitPoint: last ? { x: last.x, y: last.y } : defaults.exitPoint,
            eventPoints,
        };
    });

    return { islands, slotWidth: SLOT_WIDTH, totalWidth, totalHeight };
}

// identical to createEventPoints() in archipelagoLayout.ts (horizontal)
function createEventPoints(
    dayData: DayData,
    center: Point,
    radiusY: number,
    dayIndex: number,
): Point[] {
    const count = dayData.events.length;
    if (count === 0) return [];

    const stepY = (radiusY * 2 - 80) / count;
    const topOffset = center.y - radiusY + 50;
    const amplitude = 16;

    return dayData.events.map((_, idx) => {
        const seed = dayIndex * 42 + idx;
        const sign = posPseudoRandom(seed) < 0.5 ? -1 : 1;
        const waveX = Math.sin(idx * 1.5) * amplitude * sign;
        return { x: center.x + waveX, y: topOffset + (idx + 0.5) * stepY };
    });
}
