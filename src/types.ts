export type WeekDay = "Mo" | "Di" | "Mi" | "Do" | "Fr" | "Sa" | "So";

export const TERRAIN_NAMES = [
    "sandbank",
    "jungle",
    "skull_rock",
    "fortress",
    "volcano",
    "treasure",
] as const;

export type TerrainType = (typeof TERRAIN_NAMES)[number];
export type TerrMap = Record<TerrainType, string>;
export const terrColors: TerrMap = {
    sandbank: "#d8c59d",
    jungle: "#8da37d",
    skull_rock: "#91897e",
    fortress: "#b48b71",
    volcano: "#7a5c58",
    treasure: "#c9a85c",
};

export interface MapEvent {
    id: string;
    title: string;
    time?: string;
    location?: string;
    description?: string;
    isMainEvent?: boolean;
}

export interface DayData {
    day: WeekDay;
    label: string;
    events: MapEvent[];
    terrain?: TerrainType;
}

export interface Point {
    x: number;
    y: number;
}

export type MapOrientation = "horizontal" | "vertical";

/** Pre-measured text of a compact event card (strip views). */
export interface CompactCardMetrics {
    titleLines: string[];
    locationLines: string[];
    height: number;
}

export interface Island {
    dayData: DayData;
    index: number;
    center: Point;
    radiusX: number;
    radiusY: number;
    entryPoint: Point;
    exitPoint: Point;
    eventPoints: Point[];
    /** Dashed footpath across the island, through all event pins. */
    inlandPath: string;
    /** Only set by the strip layout (compact cards). */
    cards?: CompactCardMetrics[];
}

/** Result of every layout: islands in one SVG coordinate system plus the sea route. */
export interface MapLayout {
    islands: Island[];
    totalWidth: number;
    totalHeight: number;
    route: string;
}
