import type { DayData, TerrainType } from "../../types";
import { terrColors, TERRAIN_NAMES } from "../../types";
import { posPseudoRandom } from "../util/random";

/**
 * Returns the configuration for an island based on the days content.
 *
 * @param dayData contains data for the day
 * @param isLastDay true if schedule ends after the day
 * @param index position of the island; seeds the terrain when the data has none
 * @returns configuration of an island for the day specified through it's data
 */
export function getIslandConfig(
    dayData?: DayData,
    isLastDay: boolean = false,
    index: number = 0,
) {
    const eventCount = dayData?.events?.length || 0;
    const hasMainEvent = dayData?.events?.some((e) => e.isMainEvent) || false;

    let terrain: TerrainType = dayData?.terrain || pickTerrain(index);

    if (isLastDay) {
        terrain = "treasure";
    }
    const landColor = terrColors[terrain];
    const beachColor = "#c2a679";

    return { landColor, beachColor, hasMainEvent, eventCount, terrain };
}

/** Deterministic, so an island keeps its look across re-renders. "treasure" is reserved for the last day. */
function pickTerrain(index: number): TerrainType {
    const pool = TERRAIN_NAMES.filter((t) => t !== "treasure");
    return pool[Math.floor(posPseudoRandom(index * 13 + 7) * pool.length) % pool.length];
}
