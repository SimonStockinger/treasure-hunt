/**
 * Every view renders into the same skeleton:
 *   .parchment-frame.<classes>  >  .map-viewport  >  content
 * CSS decides per class whether the viewport scrolls (see styles/views.css).
 */
export function mountFrame(
    frame: HTMLElement,
    classes: string[],
    content: string,
): HTMLElement {
    // keep the scroll position when the same kind of view is redrawn
    const old = frame.querySelector<HTMLElement>(".map-viewport");
    const keep =
        old && frame.className === ["parchment-frame", ...classes].join(" ")
            ? { left: old.scrollLeft, top: old.scrollTop }
            : null;

    frame.className = ["parchment-frame", ...classes].join(" ");
    frame.innerHTML = `<div class="map-viewport">${content}</div>`;
    const viewport = frame.querySelector<HTMLElement>(".map-viewport")!;
    if (keep) {
        viewport.scrollLeft = keep.left;
        viewport.scrollTop = keep.top;
    }
    return viewport;
}

/**
 * Scrolls the viewport so today's island is visible: centered horizontally,
 * or with its top edge in view vertically. No-op if the viewport does not scroll.
 */
export function revealDay(viewport: HTMLElement, dayKey: string, axis: "x" | "y") {
    const target =
        viewport.querySelector<Element>(`.snap-point[data-day="${dayKey}"]`) ??
        viewport.querySelector<Element>(`.island-group[data-day="${dayKey}"]`);
    if (!target) return;

    const scroll = () => {
        const vp = viewport.getBoundingClientRect();
        const t = target.getBoundingClientRect();
        if (axis === "x") {
            viewport.scrollLeft += t.left - vp.left - (vp.width - t.width) / 2;
        } else {
            viewport.scrollTop += t.top - vp.top - Math.max(0, (vp.height - t.height) / 2);
        }
    };
    scroll();
    requestAnimationFrame(scroll); // layout may not be final yet (element just attached)
}
