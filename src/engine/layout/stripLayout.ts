import type { DayData, Island, MapLayout, Point } from "../../types";
import {
    ISLAND_SPAN,
    PIN_X,
    CARD_GAP,
    measureCompactCard,
} from "./compactCard";
import { generateInlandSubPath } from "../rendering/seamlessPath";
import { buildStripRoute } from "../rendering/stripRoute";

/** Direction in which the strip runs (= scroll direction). */
export type StripAxis = "x" | "y";

/** Range of one island along the strip axis; used for scroll snapping. */
export interface StripSlot {
    day: string;
    start: number;
    size: number;
}

export interface StripLayout extends MapLayout {
    axis: StripAxis;
    slots: StripSlot[];
    /** Open-sea spots before, between and after the islands (for decoration). */
    gaps: Point[];
}

const ISLAND_RX = 156;
const ISLAND_PAD_Y = 64; // land extends this far above/below the card stack
const EMPTY_STACK = 40;

// --- x axis: islands side by side ---
const X_START_PAD = 130; // open sea before the first island (compass lives here)
const X_END_PAD = 130; // open sea after the last island (sea monster)
const X_MIN_SPACE = 290; // banner above + reef/route below + wobble room
const X_WOBBLE = [0, 22, -14, 24, -20, 12, -6]; // vertical offset per day -> winding route

// --- y axis: islands stacked ---
const Y_SIDE_PAD = 20; // sea left/right of the island slot (the route bulges into it)
const Y_START_PAD = 150; // open sea above the first island (compass)
const Y_END_PAD = 130; // open sea below the last island (sea monster)
const Y_BANNER = 50; // room above the land for the day banner
const Y_GAP = 70; // sea between two islands
const Y_WOBBLE = [0, 14, -10, 16, -12, 8, -4]; // horizontal offset per day

interface PreparedDay {
    dayData: DayData;
    cards: ReturnType<typeof measureCompactCard>[];
    stack: number;
}

/**
 * Continuous map of compact islands with single-column cards
 * ("scroll-x" and narrow "scroll-y"). One island fits one phone screen.
 *
 * @param week normalized week (see normalizeWeek)
 */
export function layoutStrip(week: DayData[], axis: StripAxis): StripLayout {
    const prepared: PreparedDay[] = week.map((dayData) => {
        const cards = dayData.events.map(measureCompactCard);
        const stack = cards.length
            ? cards.reduce((s, c) => s + c.height, 0) +
              (cards.length - 1) * CARD_GAP
            : EMPTY_STACK;
        return { dayData, cards, stack };
    });

    return axis === "x" ? layoutX(prepared) : layoutY(prepared);
}

function layoutX(prepared: PreparedDay[]): StripLayout {
    const maxStack = Math.max(...prepared.map((p) => p.stack));
    const totalHeight = Math.ceil(maxStack + X_MIN_SPACE);
    const totalWidth = X_START_PAD + prepared.length * ISLAND_SPAN + X_END_PAD;
    const baseCY = totalHeight / 2;

    const islands = prepared.map((p, index) =>
        buildIsland(
            p,
            index,
            X_START_PAD + index * ISLAND_SPAN,
            baseCY + (X_WOBBLE[index] ?? 0),
        ),
    );

    const slots = islands.map((isl) => ({
        day: isl.dayData.day,
        start: isl.center.x - ISLAND_SPAN / 2,
        size: ISLAND_SPAN,
    }));
    const gaps = [...islands.map((_, k) => k), islands.length].map((k) => ({
        x: X_START_PAD + k * ISLAND_SPAN,
        y: totalHeight / 2,
    }));

    return {
        axis: "x",
        islands,
        totalWidth,
        totalHeight,
        slots,
        gaps,
        route: buildStripRoute(islands, "x", totalHeight),
    };
}

function layoutY(prepared: PreparedDay[]): StripLayout {
    const totalWidth = ISLAND_SPAN + 2 * Y_SIDE_PAD;
    const islands: Island[] = [];
    const slots: StripSlot[] = [];
    const gaps: Point[] = [{ x: totalWidth / 2, y: Y_START_PAD / 2 }];

    let cursor = Y_START_PAD;
    prepared.forEach((p, index) => {
        const radiusY = p.stack / 2 + ISLAND_PAD_Y;
        const cy = cursor + Y_BANNER + radiusY;
        const x0 = Y_SIDE_PAD + (Y_WOBBLE[index] ?? 0);
        islands.push(buildIsland(p, index, x0, cy));

        const end = cy + radiusY + Y_GAP / 2;
        slots.push({ day: p.dayData.day, start: cursor, size: end - cursor });
        cursor = cy + radiusY + Y_GAP;
        gaps.push({ x: totalWidth / 2, y: cursor - Y_GAP / 2 });
    });

    const totalHeight = Math.ceil(cursor - Y_GAP + Y_END_PAD);
    gaps[gaps.length - 1] = { x: totalWidth / 2, y: totalHeight - Y_END_PAD / 2 };

    return {
        axis: "y",
        islands,
        totalWidth,
        totalHeight,
        slots,
        gaps,
        route: buildStripRoute(islands, "y", totalHeight),
    };
}

/** x0 = left edge of the island slot, cy = vertical center of the island. */
function buildIsland(
    p: PreparedDay,
    index: number,
    x0: number,
    cy: number,
): Island {
    let y = cy - p.stack / 2;
    const eventPoints = p.cards.map((c) => {
        const pt = { x: x0 + PIN_X, y: y + c.height / 2 };
        y += c.height + CARD_GAP;
        return pt;
    });
    const entryPoint = eventPoints[0] ?? { x: x0 + PIN_X, y: cy };
    const exitPoint = eventPoints[eventPoints.length - 1] ?? entryPoint;
    const pins = eventPoints.length ? eventPoints : [entryPoint];

    return {
        dayData: p.dayData,
        index,
        center: { x: x0 + ISLAND_SPAN / 2, y: cy },
        radiusX: ISLAND_RX,
        radiusY: p.stack / 2 + ISLAND_PAD_Y,
        entryPoint,
        exitPoint,
        eventPoints,
        cards: p.cards,
        inlandPath: `M ${pins[0].x.toFixed(1)} ${pins[0].y.toFixed(1)}${generateInlandSubPath(pins)}`,
    };
}
