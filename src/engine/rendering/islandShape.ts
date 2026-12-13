import type { Point } from "../../types";
import { pseudoRandom } from "../util/random";

/** Seed of an island's coastline noise (layout and renderer must agree). */
export const islandSeed = (index: number) => (index + 1) * 42;

/** Coastline expansion of the sand ring around the land (archipelago islands). */
export const SAND_EXPAND = 16;

function coastlinePoints(
    center: Point,
    rx: number,
    ry: number,
    seed: number,
    expand: number,
): Point[] {
    const count = 16;
    const points: Point[] = [];
    for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const noise = 0.82 + pseudoRandom(seed + i * 5) * 0.36;
        points.push({
            x: center.x + Math.cos(angle) * (rx + expand) * noise,
            y: center.y + Math.sin(angle) * (ry + expand) * noise,
        });
    }
    return points;
}

/** Organic, egg-shaped coastline (archipelago islands). */
export function generateCoastline(
    center: Point,
    rx: number,
    ry: number,
    seed: number,
    expand: number = 0,
): string {
    return smoothClosedPath(coastlinePoints(center, rx, ry, seed, expand));
}

/**
 * Vertical extent of a coastline. The smoothed path stays inside the
 * convex hull of its vertices, so the vertices give a safe bound.
 */
export function coastlineYBounds(
    center: Point,
    rx: number,
    ry: number,
    seed: number,
    expand: number = 0,
): { minY: number; maxY: number } {
    const ys = coastlinePoints(center, rx, ry, seed, expand).map((p) => p.y);
    return { minY: Math.min(...ys), maxY: Math.max(...ys) };
}

/**
 * Compact coastline (strip islands): a superellipse, i.e. a rounded, nearly
 * rectangular blob with only slight noise, so the card column sits on land.
 */
export function generateCompactCoastline(
    center: Point,
    rx: number,
    ry: number,
    seed: number,
    expand: number = 0,
): string {
    const count = 28;
    const exponent = 4; // higher = boxier, lower = rounder
    const points: Point[] = [];
    for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const c = Math.cos(angle);
        const s = Math.sin(angle);
        const noise = 0.94 + pseudoRandom(seed + i * 5) * 0.12;
        points.push({
            x: center.x + Math.sign(c) * Math.abs(c) ** (2 / exponent) * (rx + expand) * noise,
            y: center.y + Math.sign(s) * Math.abs(s) ** (2 / exponent) * (ry + expand) * noise,
        });
    }
    return smoothClosedPath(points);
}

/** Closed path through the midpoints of the polygon, using the vertices as control points. */
function smoothClosedPath(points: Point[]): string {
    let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
    for (let i = 0; i < points.length; i++) {
        const p1 = points[i];
        const p2 = points[(i + 1) % points.length];
        const midX = (p1.x + p2.x) / 2;
        const midY = (p1.y + p2.y) / 2;
        d += ` Q ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} ${midX.toFixed(1)} ${midY.toFixed(1)}`;
    }
    return d + " Z";
}
