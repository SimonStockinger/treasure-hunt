import type {
    DayData,
    Point,
    MapOrientation,
    Island,
    MapLayout,
} from "../../types";
import { posPseudoRandom } from "../util/random";
import { generateSeamlessMasterRoute } from "../rendering/seamlessPath";
import { getEventCardDimensions } from "../rendering/eventStations";
import { coastlineYBounds, islandSeed, SAND_EXPAND } from "../rendering/islandShape";

// horizontal rows: minimum positions (= the original fixed layout), grown as needed
const ROW_TOP_Y = 270;
const ROW_DISTANCE = 360;
const MIN_CANVAS_HEIGHT = 900;
const ROW_GAP = 24; // between a top-row island's lowest content and a bottom-row banner
const EDGE_PAD = 30; // between island content and the canvas edge
const BANNER_TOP = 38; // banner: centered 20 above the land radius, 36 high

interface OrientationConfig {
    canvasWidth: number | null;
    overlapFactor: number;
    endPadding: number;
    startCoord: number;
    computeRadii: (
        eventCount: number,
        hasMain: boolean,
    ) => { radiusX: number; radiusY: number };
    computeCrossCoord: (isEven: boolean) => number;
    computeDefaultPoints: (
        center: Point,
        radiusX: number,
        radiusY: number,
        isEven: boolean,
    ) => {
        entryPoint: Point;
        exitPoint: Point;
    };
}

const VERTICAL_CONFIG: OrientationConfig = {
    canvasWidth: 1000,
    overlapFactor: 0.88,
    endPadding: 120,
    startCoord: 160,
    computeRadii: (eventCount, hasMain) => ({
        radiusX: 175 + (hasMain ? 20 : 0),
        radiusY: 80 + eventCount * 36 + (hasMain ? 20 : 0),
    }),
    computeCrossCoord: (isLeft) => (isLeft ? 280 : 720),
    computeDefaultPoints: (center, radiusX, radiusY, isLeft) => {
        const offsetX = (isLeft ? 1 : -1) * radiusX * 0.65;
        return {
            entryPoint: { x: center.x + offsetX, y: center.y - radiusY * 0.6 },
            exitPoint: { x: center.x + offsetX, y: center.y + radiusY * 0.6 },
        };
    },
};

const HORIZONTAL_CONFIG: OrientationConfig = {
    canvasWidth: null,
    overlapFactor: 0.9,
    endPadding: 160,
    startCoord: 180,
    computeRadii: (eventCount, hasMain) => ({
        radiusX: 100 + eventCount * 12 + (hasMain ? 20 : 0),
        radiusY: 140 + eventCount * 18 + (hasMain ? 20 : 0),
    }),
    computeCrossCoord: (isTop) => (isTop ? 270 : 630), // provisional, see separateRows
    computeDefaultPoints: (center, radiusX, radiusY, isTop) => {
        const offsetY = (isTop ? 1 : -1) * radiusY * 0.6;
        return {
            entryPoint: { x: center.x - radiusX * 0.6, y: center.y + offsetY },
            exitPoint: { x: center.x + radiusX * 0.6, y: center.y + offsetY },
        };
    },
};

/**
 * Organic archipelago on a single canvas ("map" view and wide "scroll-y").
 * Island size grows with the number of events; cards alternate left/right.
 *
 * @param week normalized week (see normalizeWeek)
 */
export function layoutArchipelago(
    week: DayData[],
    orientation: MapOrientation = "vertical",
): MapLayout {
    const isVertical = orientation === "vertical";
    const config = isVertical ? VERTICAL_CONFIG : HORIZONTAL_CONFIG;
    const islands: Island[] = [];

    let currentMainCoord = config.startCoord;
    let prevRadiusMain = 0;

    week.forEach((dayData, index) => {
        const eventCount = Math.max(dayData.events.length, 1);
        const hasMain = dayData.events.some((e) => e.isMainEvent);
        const { radiusX, radiusY } = config.computeRadii(eventCount, hasMain);

        const radiusMain = isVertical ? radiusY : radiusX;
        const isEven = index % 2 === 0;
        const crossCoord = config.computeCrossCoord(isEven);

        if (index === 0) {
            currentMainCoord = config.startCoord + radiusMain;
        } else {
            currentMainCoord +=
                (prevRadiusMain + radiusMain) * config.overlapFactor;
        }
        prevRadiusMain = radiusMain;

        const center: Point = isVertical
            ? { x: crossCoord, y: currentMainCoord }
            : { x: currentMainCoord, y: crossCoord };

        const eventPoints = createEventPoints(
            dayData,
            center,
            radiusY,
            orientation,
            index,
        );
        const { entryPoint, exitPoint } = resolveBoundaryPoints(
            eventPoints,
            config.computeDefaultPoints(center, radiusX, radiusY, isEven),
        );

        islands.push({
            dayData,
            index,
            center,
            radiusX,
            radiusY,
            entryPoint,
            exitPoint,
            eventPoints,
            inlandPath: "", // set by generateSeamlessMasterRoute
        });
    });

    const totalDimension =
        currentMainCoord + prevRadiusMain + config.endPadding;
    const totalHeight = isVertical
        ? totalDimension
        : separateRows(islands);

    const route = generateSeamlessMasterRoute(islands);

    return {
        islands,
        totalWidth: isVertical
            ? (config.canvasWidth as number)
            : totalDimension,
        totalHeight,
        route,
    };
}

/** How far an island's content reaches above and below its center. */
function verticalExtent(isl: Island): { above: number; below: number } {
    const { center, radiusX, radiusY, dayData, eventPoints } = isl;
    const sand = coastlineYBounds(center, radiusX, radiusY, islandSeed(isl.index), SAND_EXPAND);

    let below = sand.maxY - center.y;
    dayData.events.forEach((event, i) => {
        const pt = eventPoints[i];
        if (!pt) return;
        // active cards are not taller, only their shadow grows
        const { boxH } = getEventCardDimensions(event, false);
        below = Math.max(below, pt.y + boxH / 2 - center.y);
    });

    const above = Math.max(radiusY + BANNER_TOP, center.y - sand.minY);
    return { above, below };
}

function shiftIsland(isl: Island, dy: number) {
    const move = (p: Point) => ({ x: p.x, y: p.y + dy });
    isl.center = move(isl.center);
    isl.entryPoint = move(isl.entryPoint);
    isl.exitPoint = move(isl.exitPoint);
    isl.eventPoints = isl.eventPoints.map(move);
}

/**
 * Horizontal layout: places the top row (even days) and bottom row (odd days)
 * so that no island's cards or coast reach into a neighbour's banner, and
 * grows the canvas height when the islands are tall. Returns the canvas height.
 */
function separateRows(islands: Island[]): number {
    const ext = islands.map(verticalExtent);
    const isTop = (i: number) => i % 2 === 0;
    const rowMax = (top: boolean, key: "above" | "below") =>
        Math.max(0, ...ext.filter((_, i) => isTop(i) === top).map((e) => e[key]));

    const topY = Math.max(ROW_TOP_Y, EDGE_PAD + rowMax(true, "above"));

    // bottom islands sit diagonally between two top islands and overlap both in x
    let distance = ROW_DISTANCE;
    islands.forEach((_, j) => {
        if (isTop(j)) return;
        for (const i of [j - 1, j + 1]) {
            if (ext[i]) distance = Math.max(distance, ext[i].below + ext[j].above + ROW_GAP);
        }
    });
    const bottomY = topY + distance;

    islands.forEach((isl, i) => shiftIsland(isl, (isTop(i) ? topY : bottomY) - isl.center.y));

    return Math.ceil(
        Math.max(
            MIN_CANVAS_HEIGHT,
            topY + rowMax(true, "below") + EDGE_PAD,
            bottomY + rowMax(false, "below") + EDGE_PAD,
        ),
    );
}

function resolveBoundaryPoints(
    eventPoints: Point[],
    defaultPoints: { entryPoint: Point; exitPoint: Point },
): { entryPoint: Point; exitPoint: Point } {
    if (eventPoints.length === 0) {
        return defaultPoints;
    }

    const first = eventPoints[0];
    const last = eventPoints[eventPoints.length - 1];

    return {
        entryPoint: { x: first.x, y: first.y },
        exitPoint: { x: last.x, y: last.y },
    };
}

function createEventPoints(
    dayData: DayData,
    center: Point,
    radiusY: number,
    orientation: MapOrientation,
    dayIndex: number,
): Point[] {
    const count = dayData.events.length;
    if (count === 0) return [];

    const stepY = (radiusY * 2 - 80) / count;
    const topOffset = center.y - radiusY + 50;
    const amplitude = orientation === "vertical" ? 32 : 16;

    return dayData.events.map((_, idx) => {
        const seed = dayIndex * 42 + idx;
        const sign = posPseudoRandom(seed) < 0.5 ? -1 : 1;
        const waveX = Math.sin(idx * 1.5) * amplitude * sign;

        return {
            x: center.x + waveX,
            y: topOffset + (idx + 0.5) * stepY,
        };
    });
}
