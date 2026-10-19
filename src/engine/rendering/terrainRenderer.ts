import type { Point, TerrainType } from "../../types";

// Base ship asset
import dockedShipSvg from "../../assets/pirate-ship-svgrepo-com.svg";

// Island & decoration assets
import treasureChestSvg from "../../assets/environment/island/chest-treasure-svgrepo-com.svg";
import chestSvg from "../../assets/environment/island/chest-svgrepo-com.svg";
import hookSvg from "../../assets/environment/island/hook-svgrepo-com.svg";
import jollyRogerSvg from "../../assets/environment/island/jolly-roger-piracy-svgrepo-com.svg";
import pirateSvg from "../../assets/environment/island/pirate-svgrepo-com.svg";
import parrotSvg from "../../assets/environment/island/parrot-svgrepo-com.svg";
import rumSvg from "../../assets/environment/island/rum-svgrepo-com.svg";
import treasureMapSvg from "../../assets/environment/island/treasure-map-svgrepo-com.svg";
import swordSvg from "../../assets/environment/island/sword-svgrepo-com.svg";
import deadPirateSvg from "../../assets/environment/island/dead-pirate-svgrepo-com.svg";

export interface CompassRoseOptions {
    center?: Point;
    scale?: number;
}

/**
 * Renders the navigational compass rose.
 * Pass scale < 1.0 (e.g., 0.6) to shrink it down.
 */
export function renderCompassRose(
    centerOrOptions: Point | CompassRoseOptions = { x: 1080, y: 120 },
    maybeScale: number = 1,
): string {
    const center: Point =
        "x" in centerOrOptions
            ? centerOrOptions
            : (centerOrOptions.center ?? { x: 1080, y: 120 });
    const scale: number =
        "scale" in centerOrOptions && centerOrOptions.scale !== undefined
            ? centerOrOptions.scale
            : maybeScale;

    const size = 55;

    return `
    <g class="compass-rose" transform="translate(${center.x}, ${center.y}) scale(${scale})" opacity="0.85">
      <!-- Outer Rings -->
      <circle r="${size}" fill="none" stroke="#6b4423" stroke-width="1.5" stroke-dasharray="2,3" />
      <circle r="${size - 8}" fill="none" stroke="#6b4423" stroke-width="2" />

      <!-- North Point -->
      <polygon points="0,-${size + 5} 7,-6 0,0" fill="#b71c1c" />
      <polygon points="0,-${size + 5} -7,-6 0,0" fill="#8b261b" />

      <!-- South Point -->
      <polygon points="0,${size} 6,6 0,0" fill="#5c4033" />
      <polygon points="0,${size} -6,6 0,0" fill="#3e2723" />

      <!-- East Point -->
      <polygon points="${size},0 6,6 0,0" fill="#5c4033" />
      <polygon points="${size},0 6,-6 0,0" fill="#3e2723" />

      <!-- West Point -->
      <polygon points="-${size},0 -6,6 0,0" fill="#5c4033" />
      <polygon points="-${size},0 -6,-6 0,0" fill="#3e2723" />

      <!-- North Indicator -->
      <text x="0" y="-${size + 10}" text-anchor="middle" font-family="'Cinzel Decorative', Georgia, serif" font-weight="900" font-size="14" fill="#8b261b">N</text>
      <circle r="4" fill="#3e2723" />
    </g>
  `;
}

export function renderSeaWaves(points: Point[]): string {
    return points
        .map(
            (p) => `
    <path d="M ${p.x - 15} ${p.y} Q ${p.x - 7.5} ${p.y - 4} ${p.x} ${p.y} Q ${p.x + 7.5} ${p.y - 4} ${p.x + 15} ${p.y}"
          fill="none" stroke="#8d6e63" stroke-width="1.2" opacity="0.45" stroke-linecap="round" />
  `,
        )
        .join("");
}

export function renderSeaMonster(position: Point = { x: 800, y: 220 }): string {
    return `
    <g class="sea-monster" transform="translate(${position.x}, ${position.y})" opacity="0.65">
      <path d="M -30 10 Q -20 -15 -10 10 Q 0 -20 10 10 Q 20 -10 30 10" fill="none" stroke="#3e2723" stroke-width="2.5" stroke-linecap="round" />
      <path d="M 30 10 Q 42 0 38 -15 Q 32 -18 30 -10" fill="none" stroke="#3e2723" stroke-width="2.5" stroke-linecap="round" />
      <text x="0" y="24" text-anchor="middle" font-size="9" font-style="italic" fill="#5c4033">Hic sunt dracones</text>
    </g>
  `;
}

export function renderShip(position: Point = { x: 300, y: 300 }): string {
    return `
    <g class="ship" transform="translate(${position.x}, ${position.y}) scale(0.85)" opacity="0.75">
      <path d="M -20 5 L 20 5 Q 16 16 -5 16 L -16 16 Z" fill="#4a2e18" stroke="#2b1704" stroke-width="1.5" />
      <line x1="0" y1="5" x2="0" y2="-22" stroke="#2b1704" stroke-width="2" />
      <path d="M 0 -20 Q 12 -13 0 -5 Z" fill="#fdfbf7" stroke="#2b1704" stroke-width="1.2" />
      <polygon points="0,-22 -7,-18 0,-15" fill="#1a1a1a" />
    </g>
  `;
}

/**
 * Generic SVG Icon helper with centered alignment and optional opacity/rotation.
 */
export function renderSvgAsset(
    src: string,
    center: Point,
    size: number = 36,
    rotation: number = 0,
    opacity: number = 1,
): string {
    const half = size / 2;
    const rot =
        rotation !== 0 ? `rotate(${rotation} ${center.x} ${center.y})` : "";
    return `
    <g class="terrain-asset" ${rot ? `transform="${rot}"` : ""} opacity="${opacity}">
      <image
        href="${src}"
        x="${center.x - half}"
        y="${center.y - half}"
        width="${size}"
        height="${size}"
        preserveAspectRatio="xMidYMid meet"
      />
    </g>
  `;
}

/**
 * Renders key terrain landmarks or pirate assets by type.
 */
export function renderTerrainFeature(
    center: Point,
    terrain: TerrainType | string,
): string {
    switch (terrain) {
        case "skull_rock":
        case "dead_pirate":
            return renderSvgAsset(
                deadPirateSvg,
                { x: center.x, y: center.y - 4 },
                40,
            );

        case "pirate_camp":
        case "pirate":
            return renderSvgAsset(
                pirateSvg,
                { x: center.x, y: center.y - 4 },
                42,
            );

        case "flag":
        case "jolly_roger":
            return renderSvgAsset(
                jollyRogerSvg,
                { x: center.x, y: center.y - 6 },
                34,
            );

        case "parrot":
            return renderSvgAsset(
                parrotSvg,
                { x: center.x, y: center.y - 4 },
                30,
            );

        case "rum":
            return renderSvgAsset(rumSvg, { x: center.x, y: center.y - 2 }, 26);

        case "sword":
            return renderSvgAsset(swordSvg, center, 32, -25);

        case "hook":
            return renderSvgAsset(hookSvg, center, 26);

        case "map":
        case "treasure_map":
            return renderSvgAsset(
                treasureMapSvg,
                { x: center.x, y: center.y },
                32,
            );

        case "chest":
            return renderSvgAsset(
                chestSvg,
                { x: center.x, y: center.y - 2 },
                36,
            );

        case "treasure":
            return `
        <g class="treasure-chest">
          <image
            href="${treasureChestSvg}"
            x="${center.x - 24}"
            y="${center.y - 24}"
            width="48"
            height="48"
            preserveAspectRatio="xMidYMid meet"
          />
        </g>
      `;

        case "volcano":
            return `
        <g transform="translate(${center.x}, ${center.y - 5})">
          <polygon points="-16,10 0,-12 16,10" fill="#4e342e" stroke="#2b1704" stroke-width="1.5" />
          <polygon points="-4,-12 0,-8 4,-12" fill="#bf360c" />
          <path d="M 0 -12 Q -6 -20 0 -26 Q 6 -32 2 -38" fill="none" stroke="#8d6e63" stroke-width="1.5" stroke-dasharray="2,3" opacity="0.7" />
        </g>
      `;

        case "fortress":
            return `
        <g transform="translate(${center.x}, ${center.y - 5})">
          <rect x="-12" y="-4" width="24" height="14" fill="#5d4037" stroke="#2b1704" stroke-width="1.5" />
          <rect x="-12" y="-9" width="6" height="5" fill="#5d4037" stroke="#2b1704" stroke-width="1" />
          <rect x="-3" y="-9" width="6" height="5" fill="#5d4037" stroke="#2b1704" stroke-width="1" />
          <rect x="6" y="-9" width="6" height="5" fill="#5d4037" stroke="#2b1704" stroke-width="1" />
          <path d="M -3 10 L -3 4 Q 0 1 3 4 L 3 10 Z" fill="#2b1704" />
        </g>
      `;

        case "jungle":
        case "sandbank":
        default:
            return `
        <g transform="translate(${center.x}, ${center.y - 4})">
          <path d="M -3 10 Q -1 0 4 -8" fill="none" stroke="#4e342e" stroke-width="2.5" stroke-linecap="round" />
          <path d="M 4 -8 Q -4 -16 -8 -10" fill="none" stroke="#2e7d32" stroke-width="2" stroke-linecap="round" />
          <path d="M 4 -8 Q 6 -18 14 -12" fill="none" stroke="#2e7d32" stroke-width="2" stroke-linecap="round" />
          <path d="M 4 -8 Q 12 -4 12 2" fill="none" stroke="#2e7d32" stroke-width="1.8" stroke-linecap="round" />
        </g>
      `;
    }
}

/**
 * Generates thematic environment decorations for an island or beach cluster.
 */
export function renderIslandClutter(origin: Point, seed: number = 0): string {
    const assets = [
        { svg: rumSvg, size: 22, offset: { x: -28, y: 15 }, rot: 12 },
        { svg: swordSvg, size: 26, offset: { x: 24, y: 18 }, rot: -35 },
        { svg: jollyRogerSvg, size: 30, offset: { x: 32, y: -22 }, rot: 0 },
        { svg: deadPirateSvg, size: 32, offset: { x: -30, y: -18 }, rot: 0 },
        { svg: hookSvg, size: 20, offset: { x: 10, y: 24 }, rot: 45 },
        { svg: parrotSvg, size: 26, offset: { x: -16, y: -30 }, rot: 0 },
        { svg: treasureMapSvg, size: 28, offset: { x: 26, y: -10 }, rot: -10 },
    ];

    // Pick 2 items deterministically based on seed
    const first = assets[Math.abs(seed) % assets.length];
    const second = assets[Math.abs(seed + 3) % assets.length];

    return `
    <g class="island-clutter">
      ${renderSvgAsset(
          first.svg,
          { x: origin.x + first.offset.x, y: origin.y + first.offset.y },
          first.size,
          first.rot,
          0.8,
      )}
      ${renderSvgAsset(
          second.svg,
          { x: origin.x + second.offset.x, y: origin.y + second.offset.y },
          second.size,
          second.rot,
          0.8,
      )}
    </g>
  `;
}

export function renderDockedShip(
    pos: Point,
    shipSvgUrl: string = dockedShipSvg,
    size: { width: number; height: number } = { width: 96, height: 96 },
): string {
    const offsetX = -(size.width / 2);
    const offsetY = -(size.height * 0.75);

    return `
    <g transform="translate(${pos.x}, ${pos.y})">
      <g class="docked-flagship-bob">
        <image
          href="${shipSvgUrl}"
          x="${offsetX}"
          y="${offsetY}"
          width="${size.width}"
          height="${size.height}"
          preserveAspectRatio="xMidYMid meet"
        />
      </g>
    </g>
  `;
}
