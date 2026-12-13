import type { MapEvent, CompactCardMetrics } from "../../types";

/** Size of one island slot along the strip (land + reef + sea gap). */
export const ISLAND_SPAN = 430;
/** Pin column / card position, relative to the left edge of the island slot. */
export const PIN_X = 84;
export const CARD_X = 106;
export const CARD_WIDTH = 246;
export const CARD_GAP = 14;
export const LINE_H = 19;

const TITLE_CHAR_W = 9.4; // avg glyph width at 15px bold; tune to your font
const LOC_CHAR_W = 7.2;

const ellipsize = (line: string, maxChars: number) =>
    line.length > maxChars
        ? line.slice(0, Math.max(1, maxChars - 1)).trimEnd() + "…"
        : line;

/** Word wrap into at most maxLines lines; overflow is ellipsized. */
function wrap(text: string, maxChars: number, maxLines: number): string[] {
    const lines: string[] = [];
    let cur = "";
    for (const word of text.split(/\s+/).filter(Boolean)) {
        const next = cur ? `${cur} ${word}` : word;
        if (next.length <= maxChars || !cur) {
            cur = next;
        } else {
            lines.push(cur);
            cur = word;
        }
    }
    if (cur) lines.push(cur);

    if (lines.length > maxLines) {
        const kept = lines.slice(0, maxLines);
        const last = kept[maxLines - 1];
        kept[maxLines - 1] =
            last.slice(0, Math.max(1, maxChars - 1)).trimEnd() + "…";
        return kept;
    }
    return lines.map((l) => ellipsize(l, maxChars));
}

export function measureCompactCard(event: MapEvent): CompactCardMetrics {
    const innerW = CARD_WIDTH - 28;
    const titleLines = wrap(
        event.title ?? "",
        Math.floor(innerW / TITLE_CHAR_W),
        2,
    );
    const locationLines = event.location
        ? wrap(event.location, Math.floor(innerW / LOC_CHAR_W) - 3, 1)
        : [];
    const height =
        44 +
        (Math.max(titleLines.length, 1) - 1) * LINE_H +
        (locationLines.length ? 20 : 0) +
        14;
    return { titleLines, locationLines, height };
}
