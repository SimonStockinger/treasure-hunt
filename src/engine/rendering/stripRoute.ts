import type { Island, Point } from "../../types";
import type { StripAxis } from "../layout/stripLayout";
import { ISLAND_SPAN } from "../layout/compactCard";
import { generateInlandSubPath } from "./seamlessPath";

const SEA_CLEARANCE = 26; // distance between the island's reef and the route below it
const REEF_BOTTOM = 13; // reef expand (12) * max noise (1.06)
const Y_BULGE = 75; // how far the route swings out into the sea between stacked islands

const f = (n: number) => n.toFixed(1);
const pinsOf = (isl: Island): Point[] =>
    isl.eventPoints.length ? isl.eventPoints : [isl.entryPoint];

/**
 * One continuous route through the whole week:
 * open sea -> pins of day 1 -> sea -> pins of day 2 -> ...
 */
export function buildStripRoute(
    islands: Island[],
    axis: StripAxis,
    totalHeight: number,
): string {
    if (islands.length === 0) return "";
    const parts: string[] = [];

    islands.forEach((isl, i) => {
        const pins = pinsOf(isl);
        const entry = pins[0];
        const exit = pins[pins.length - 1];

        if (i === 0) parts.push(approach(entry, axis));
        parts.push(generateInlandSubPath(pins));

        const next = islands[i + 1];
        if (!next) return;
        const nEntry = pinsOf(next)[0];

        parts.push(
            axis === "x"
                ? crossingX(isl, next, exit, nEntry, totalHeight)
                : crossingY(exit, nEntry),
        );
    });

    return parts.join(" ");
}

function approach(entry: Point, axis: StripAxis): string {
    return axis === "x"
        ? // from the open sea on the left
          `M ${f(entry.x - 120)} ${f(entry.y - 40)} C ${f(entry.x - 70)} ${f(entry.y - 40)}, ${f(entry.x - 50)} ${f(entry.y)}, ${f(entry.x)} ${f(entry.y)}`
        : // from the open sea above, passing left of the day banner
          `M ${f(entry.x - 50)} ${f(entry.y - 130)} C ${f(entry.x - 55)} ${f(entry.y - 60)}, ${f(entry.x - 40)} ${f(entry.y)}, ${f(entry.x)} ${f(entry.y)}`;
}

/** Side by side: leave the island at the bottom, sail below it, rise through the gap. */
function crossingX(
    isl: Island,
    next: Island,
    exit: Point,
    nEntry: Point,
    totalHeight: number,
): string {
    const ySea = Math.min(
        isl.center.y + isl.radiusY + REEF_BOTTOM + SEA_CLEARANCE,
        totalHeight - 16,
    );
    const b1x = exit.x + 46;
    const gx = next.center.x - ISLAND_SPAN / 2; // boundary between both slots
    const gy = (ySea + nEntry.y) / 2;

    return [
        // down out of the island, turn right
        `C ${f(exit.x)} ${f(exit.y + (ySea - exit.y) * 0.5)}, ${f(exit.x + 8)} ${f(ySea)}, ${f(b1x)} ${f(ySea)}`,
        // along the island's south coast, then up into the gap
        `C ${f(b1x + 110)} ${f(ySea)}, ${f(gx)} ${f(gy + (ySea - gy) * 0.6)}, ${f(gx)} ${f(gy)}`,
        // continue up, then into the next island's first pin
        `C ${f(gx)} ${f(gy + (nEntry.y - gy) * 0.6)}, ${f(nEntry.x - 55)} ${f(nEntry.y)}, ${f(nEntry.x)} ${f(nEntry.y)}`,
    ].join(" ");
}

/** Stacked: swing out left into the sea and come back in at the next island's first pin. */
function crossingY(exit: Point, nEntry: Point): string {
    const d = nEntry.y - exit.y;
    return `C ${f(exit.x - Y_BULGE)} ${f(exit.y + d * 0.35)}, ${f(nEntry.x - Y_BULGE)} ${f(nEntry.y - d * 0.35)}, ${f(nEntry.x)} ${f(nEntry.y)}`;
}
