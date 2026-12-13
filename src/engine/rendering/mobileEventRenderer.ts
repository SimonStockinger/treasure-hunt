import type { MapEvent } from "../../types";

/** Narrow version of the old event station: same pin, same note card, same side-switching. */
export const MOBILE_CARD_WIDTH = 165;

const BASE_TITLE_FS = 14;
const MIN_TITLE_FS = 11.5;
const TITLE_CHAR_W = 8.8; // avg glyph width at 14px bold; tune to your font
const LOC_CHAR_W = 6.9; // at 12px bold
const LINE_H = 17;

const esc = (s: string) =>
    s
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

const ellipsize = (l: string, maxChars: number) =>
    l.length > maxChars
        ? l.slice(0, Math.max(1, maxChars - 1)).trimEnd() + "…"
        : l;

/** Word wrap. Never cuts a single long word (the caller shrinks the font instead). */
function wrapWords(text: string, maxChars: number, maxLines: number): string[] {
    const lines: string[] = [];
    let cur = "";
    for (const word of text.split(/\s+/).filter(Boolean)) {
        const next = cur ? `${cur} ${word}` : word;
        if (next.length <= maxChars || !cur) cur = next;
        else {
            lines.push(cur);
            cur = word;
        }
    }
    if (cur) lines.push(cur);
    if (lines.length > maxLines) {
        const kept = lines.slice(0, maxLines);
        kept[maxLines - 1] =
            ellipsize(
                kept[maxLines - 1],
                Math.max(3, kept[maxLines - 1].length - 1),
            ) + "";
        if (!kept[maxLines - 1].endsWith("…")) kept[maxLines - 1] += "…";
        return kept;
    }
    return lines;
}

export function renderMobileEventStation(
    event: MapEvent,
    x: number,
    y: number,
    isActive: boolean,
    dayKey: string,
    eventIndex: number,
): string {
    const isRightSide = eventIndex % 2 === 0;
    const innerW = MOBILE_CARD_WIDTH - 24;

    // title: wrap into 2 lines, then shrink the font so the longest line fits
    let titleLines = wrapWords(
        event.title ?? "",
        Math.floor(innerW / TITLE_CHAR_W),
        2,
    );
    const longest = Math.max(...titleLines.map((l) => l.length), 1);
    const titleFs = Math.max(
        MIN_TITLE_FS,
        Math.min(
            BASE_TITLE_FS,
            (BASE_TITLE_FS * innerW) / (longest * TITLE_CHAR_W),
        ),
    );
    const fitChars = Math.floor(
        innerW / (TITLE_CHAR_W * (titleFs / BASE_TITLE_FS)),
    );
    titleLines = titleLines.map((l) => ellipsize(l, fitChars));

    const locLines = event.location
        ? [ellipsize(event.location, Math.floor(innerW / LOC_CHAR_W) - 3)]
        : [];

    const titleY0 = 37;
    const lastTitleY = titleY0 + (Math.max(titleLines.length, 1) - 1) * LINE_H;
    const locY = lastTitleY + 20;
    const boxH = (locLines.length ? locY : lastTitleY) + 13;

    const boxX = isRightSide ? 20 : -(MOBILE_CARD_WIDTH + 20);
    const boxY = -boxH / 2;

    const titles = titleLines
        .map(
            (l, i) =>
                `<text x="12" y="${titleY0 + i * LINE_H}" font-size="${titleFs.toFixed(1)}" font-weight="900"
                       fill="${isActive ? "#8b1e0f" : "#1a0f07"}">${esc(l)}</text>`,
        )
        .join("");

    return `
    <g transform="translate(${x}, ${y})"
       class="event-node ${isActive ? "is-current-active" : ""}"
       data-event-id="${esc(event.id)}"
       data-day-key="${dayKey}"
       data-day="${dayKey}">
      <g class="event-node-inner">
        <circle cx="0" cy="0" r="${isActive ? "11" : "8"}"
                fill="${isActive ? "#a71d1d" : "#4e342e"}"
                stroke="#f4ebd9" stroke-width="${isActive ? "3.5" : "2.2"}" />

        <g class="event-station-card" transform="translate(${boxX}, ${boxY})" style="cursor: pointer;">
          <rect width="${MOBILE_CARD_WIDTH}" height="${boxH}" rx="8"
                fill="${isActive ? "#fffdf5" : "#fdfaf2"}"
                stroke="${isActive ? "#a71d1d" : "#6d4c32"}"
                stroke-width="${isActive ? "3.2" : "2"}" />
          <text x="12" y="19" font-size="11.5" font-weight="bold"
                fill="${isActive ? "#a71d1d" : "#6d4c41"}">${esc(event.time || "Ganztägig")}</text>
          ${titles}
          ${
              locLines[0]
                  ? `<text x="12" y="${locY}" font-size="12" font-weight="bold" fill="#5d4037">📍 ${esc(locLines[0])}</text>`
                  : ""
          }
        </g>
      </g>
    </g>`;
}
