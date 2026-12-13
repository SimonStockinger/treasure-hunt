import type { MapView, ScrollContainment, ViewName, ViewSetting } from "./types";
import { createCanvasView } from "./canvasView";
import { createStripView } from "./stripView";

export interface ViewConfig {
    view: ViewSetting;
    /** Used by "auto" below the breakpoint. */
    mobileView: ViewName;
    /** Used by "auto" at or above the breakpoint. */
    desktopView: ViewName;
    /** Container width (px) separating narrow from wide. */
    breakpoint: number;
    scroll: ScrollContainment;
}

export const DEFAULT_CONFIG: ViewConfig = {
    view: "auto",
    mobileView: "scroll-x",
    desktopView: "map",
    breakpoint: 800,
    scroll: "page",
};

export interface ResolvedView {
    name: ViewName;
    /** Changes whenever a re-render is needed; equal keys only need a resize. */
    key: string;
    view: MapView;
}

const VIEW_ALIASES: Record<string, ViewSetting> = {
    auto: "auto",
    map: "map",
    "scroll-x": "scroll-x",
    "scroll-y": "scroll-y",
    // legacy `orientation` values
    landscape: "map",
    horizontal: "map",
    vertical: "scroll-y",
    panels: "scroll-x",
    carousel: "scroll-x",
};

/** Parses an attribute value; unknown values yield undefined. */
export function parseViewSetting(value: string | null): ViewSetting | undefined {
    return value ? VIEW_ALIASES[value.trim().toLowerCase()] : undefined;
}

export function parseViewName(value: string | null): ViewName | undefined {
    const parsed = parseViewSetting(value);
    return parsed === "auto" ? undefined : parsed;
}

/**
 * Picks the view for the given container width.
 *
 * - map:      landscape archipelago, whole week visible
 * - scroll-x: compact strip, scrolls horizontally, snaps per island
 * - scroll-y: wide container -> vertical archipelago,
 *             narrow container -> compact strip running downwards
 */
export function resolveView(config: ViewConfig, width: number): ResolvedView {
    const narrow = width < config.breakpoint;
    const name: ViewName =
        config.view === "auto"
            ? narrow
                ? config.mobileView
                : config.desktopView
            : config.view;

    switch (name) {
        case "map":
            return { name, key: "map", view: createCanvasView("horizontal", "page") };
        case "scroll-x":
            return { name, key: "scroll-x", view: createStripView("x", "contained") };
        case "scroll-y":
            return narrow
                ? {
                      name,
                      key: `scroll-y:strip:${config.scroll}`,
                      view: createStripView("y", config.scroll),
                  }
                : {
                      name,
                      key: `scroll-y:canvas:${config.scroll}`,
                      view: createCanvasView("vertical", config.scroll),
                  };
    }
}
