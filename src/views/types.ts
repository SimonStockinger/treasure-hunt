import type { Scene } from "../engine/scene";

/** View modes an embedding site can choose from. */
export type ViewName = "map" | "scroll-x" | "scroll-y";
/** Value of the `view` attribute: a fixed mode or "auto" (decided by container width). */
export type ViewSetting = ViewName | "auto";
/** scroll-y only: scroll with the page, or inside a fixed-height window. */
export type ScrollContainment = "page" | "contained";

export interface RenderOptions {
    /** Scroll today's island into view (initial render), else keep the scroll position. */
    revealToday: boolean;
}

/**
 * A rendering technique. Views only produce markup inside the frame;
 * interactions and modals are handled by the element via data attributes
 * (.island-group[data-day], .event-node[data-event-id][data-day]).
 */
export interface MapView {
    /** Replaces the content of the frame. */
    render(frame: HTMLElement, scene: Scene, opts: RenderOptions): void;
    /** Container size changed, but the view stays the same (must not reset scrolling). */
    resize?(frame: HTMLElement): void;
}
