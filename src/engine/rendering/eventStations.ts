import type { CompactCardMetrics, MapEvent, Point } from "../../types";
import { esc } from "../util/escape";
import { CARD_X, PIN_X, CARD_WIDTH, LINE_H } from "../layout/compactCard";

const ALL_DAY = "Ganztägig";

export interface EventCardDimensions {
    boxW: number;
    boxH: number;
}

export function getEventCardDimensions(
    event: MapEvent,
    isActive: boolean,
    customWidth?: number,
): EventCardDimensions {
    const boxH = event.location ? 76 : 58;
    if (customWidth !== undefined) return { boxW: customWidth, boxH };

    const titleLen = event.title ? event.title.length : 0;
    const locLen = event.location ? event.location.length + 3 : 0;
    const timeLen = (event.time || ALL_DAY).length + 3;

    const maxChars = Math.max(titleLen, locLen, timeLen, 14);
    const paddingX = isActive ? 50 : 32;
    const boxW = Math.max(210, Math.round(maxChars * 9.8) + paddingX);
    return { boxW, boxH };
}

/** Full-size card (archipelago map and island modal). */
export function renderEventStationCard(
    event: MapEvent,
    isActive: boolean,
    offsetX: number = 0,
    offsetY: number = 0,
    customWidth?: number,
    dayKey?: string,
): string {
    const { boxW, boxH } = getEventCardDimensions(event, isActive, customWidth);

    return `
     <g class="event-station-card"
        transform="translate(${offsetX}, ${offsetY})"
        data-event-id="${esc(event.id)}"
        ${dayKey ? `data-day="${esc(dayKey)}"` : ""}
        style="cursor: pointer;">
       <rect width="${boxW}" height="${boxH}" rx="8"
             fill="${isActive ? "#fffdf5" : "#fdfaf2"}"
             stroke="${isActive ? "#a71d1d" : "#6d4c32"}"
             stroke-width="${isActive ? "3.2" : "2"}"
             filter="drop-shadow(2px 5px ${isActive ? "14px rgba(167, 29, 29, 0.55)" : "6px rgba(0,0,0,0.25)"})" />

       ${
           isActive
               ? `
         <g transform="translate(${boxW - 24},${boxH / 2 + 12}) scale(1.4)">
           <text x="1" y="1" font-size="30" font-weight="900" fill="#e8d8ba" text-anchor="middle" opacity="0.9">✕</text>
           <text x="0" y="0" font-size="30" font-weight="900" fill="#a71d1d" text-anchor="middle">✕</text>
         </g>`
               : ""
       }

       <text x="14" y="20" font-size="12.5" font-weight="bold" fill="${isActive ? "#a71d1d" : "#6d4c41"}">
         ${esc(event.time || ALL_DAY)}
       </text>

       <text x="14" y="42" font-size="15" font-weight="900" fill="${isActive ? "#8b1e0f" : "#1a0f07"}">
         ${esc(event.title)}
       </text>

       ${
           event.location
               ? `
         <text x="14" y="62" font-size="12.5" font-weight="bold" fill="#5d4037">
           📍 ${esc(event.location)}
         </text>`
               : ""
       }
     </g>
   `;
}

function renderPin(isActive: boolean): string {
    return `<circle cx="0" cy="0" r="${isActive ? "11" : "8"}"
                fill="${isActive ? "#a71d1d" : "#4e342e"}"
                stroke="#f4ebd9" stroke-width="${isActive ? "3.5" : "2.2"}" />`;
}

function openNode(event: MapEvent, pt: Point, isActive: boolean, dayKey: string): string {
    return `<g transform="translate(${pt.x}, ${pt.y})"
       class="event-node ${isActive ? "is-current-active" : ""}"
       data-event-id="${esc(event.id)}"
       data-day="${esc(dayKey)}">`;
}

/** Pin + full card; cards alternate right/left of the pin. */
export function renderEventStation(
    event: MapEvent,
    pt: Point,
    isActive: boolean,
    dayKey: string,
    eventIndex: number,
): string {
    const isRightSide = eventIndex % 2 === 0;
    const { boxW, boxH } = getEventCardDimensions(event, isActive);
    const boxX = isRightSide ? 22 : -(boxW + 22);

    return `
    ${openNode(event, pt, isActive, dayKey)}
      <g class="event-node-inner">
        ${renderPin(isActive)}
        ${renderEventStationCard(event, isActive, boxX, -(boxH / 2))}
      </g>
    </g>`;
}

/** Pin + compact card (pre-measured, wrapped text), always right of the pin. */
export function renderCompactEventStation(
    event: MapEvent,
    pt: Point,
    m: CompactCardMetrics,
    isActive: boolean,
    dayKey: string,
): string {
    const titles = m.titleLines
        .map(
            (l, i) =>
                `<text x="14" y="${44 + i * LINE_H}" font-size="15" font-weight="900"
                   fill="${isActive ? "#8b1e0f" : "#1a0f07"}">${esc(l)}</text>`,
        )
        .join("");
    const locY = 44 + (Math.max(m.titleLines.length, 1) - 1) * LINE_H + 20;

    return `
    ${openNode(event, pt, isActive, dayKey)}
      <g class="event-node-inner">
        ${renderPin(isActive)}
        <g class="event-station-card" transform="translate(${CARD_X - PIN_X}, ${-m.height / 2})">
          <rect width="${CARD_WIDTH}" height="${m.height}" rx="8"
                fill="${isActive ? "#fffdf5" : "#fdfaf2"}"
                stroke="${isActive ? "#a71d1d" : "#6d4c32"}" stroke-width="${isActive ? 3.2 : 2}" />
          <text x="14" y="22" font-size="12.5" font-weight="bold"
                fill="${isActive ? "#a71d1d" : "#6d4c41"}">${esc(event.time || ALL_DAY)}</text>
          ${titles}
          ${
              m.locationLines[0]
                  ? `<text x="14" y="${locY}" font-size="12.5" font-weight="bold" fill="#5d4037">📍 ${esc(m.locationLines[0])}</text>`
                  : ""
          }
        </g>
      </g>
    </g>`;
}
