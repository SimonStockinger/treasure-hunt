import { layoutArchipelago } from "./engine/layout/archipelagoLayout";
import { layoutMobileArchipelago } from "./engine/layout/mobileLayout";
import { generateSeamlessMasterRoute } from "./engine/rendering/seamlessPath";
import { renderArchipelagoIsland } from "./engine/rendering/islandRenderer";
import { renderMobilePanels } from "./engine/rendering/mobilePanelsRenderer";
import { mobilePanelStyles } from "./engine/rendering/mobilePanelStyles";
import mapStyles from "./styles/style.css?inline";

import { renderRhumbLines } from "./engine/rendering/pirateArtRenderer";
import {
    renderCompassRose,
    renderSeaMonster,
    renderSeaWaves,
    renderDockedShip,
    renderShip,
} from "./engine/rendering/terrainRenderer";
import { getCurrentWeekDay, getActiveEventId } from "./engine/util/timeUtils";
import type { DayData, MapEvent, Point, MapOrientation } from "./types";
import {
    renderEventModal,
    renderIslandModal,
} from "./engine/rendering/modalRenderer";

const MOBILE_BREAKPOINT = 800;

/** "panels" = mobile: one snap panel per island (scrolls horizontally) */
type RenderMode = MapOrientation | "panels";

export class PirateMapElement extends HTMLElement {
    private shadow: ShadowRoot;
    private cachedData: DayData[] = [];
    private resizeObserver: ResizeObserver | null = null;

    private renderedMode: RenderMode | null = null;
    private currentDayKey = "";
    private activeEventId: string | null = null;

    constructor() {
        super();
        this.shadow = this.attachShadow({ mode: "open" });
    }

    static get observedAttributes() {
        return ["src", "orientation"];
    }

    connectedCallback() {
        this.render();
        this.setupResizeObserver();
        const src = this.getAttribute("src");
        if (src) this.loadData(src);
    }

    disconnectedCallback() {
        this.resizeObserver?.disconnect();
        this.resizeObserver = null;
    }

    attributeChangedCallback(name: string, oldValue: string, newValue: string) {
        if (oldValue === newValue) return;
        if (name === "src" && newValue) this.loadData(newValue);
        if (name === "orientation" && this.cachedData.length > 0) {
            this.updateMap(this.cachedData);
        }
    }

    private setupResizeObserver() {
        this.resizeObserver?.disconnect();
        this.resizeObserver = new ResizeObserver(() => {
            // Only re-render when the mode flips; re-rendering on every width
            // change would reset the scroll position.
            if (
                this.cachedData.length > 0 &&
                this.detectMode() !== this.renderedMode
            ) {
                this.updateMap(this.cachedData);
            }
        });
        this.resizeObserver.observe(this);
    }

    /** orientation="horizontal" | "vertical" | "panels" forces a mode; otherwise by width. */
    private detectMode(): RenderMode {
        const explicit = this.getAttribute("orientation");
        if (
            explicit === "horizontal" ||
            explicit === "vertical" ||
            explicit === "panels"
        ) {
            return explicit;
        }
        const width = this.getBoundingClientRect().width || window.innerWidth;
        return width < MOBILE_BREAKPOINT ? "panels" : "horizontal";
    }

    async loadData(url: string) {
        try {
            const response = await fetch(url);
            this.cachedData = await response.json();
            this.updateMap(this.cachedData);
        } catch (err) {
            console.error("Fehler beim Laden der Schatzkarte:", err);
        }
    }

    private render() {
        this.shadow.innerHTML = `
      <style>${mapStyles}
${mobilePanelStyles}</style>
      <div class="parchment-frame"></div>
    `;
        this.renderedMode = null;
        this.bindInteractions(); // once per frame
    }

    // ------------------------------------------------------------------
    // Rendering
    // ------------------------------------------------------------------

    private updateMap(days: DayData[]) {
        const frame =
            this.shadow.querySelector<HTMLElement>(".parchment-frame");
        if (!frame) return;

        const mode = this.detectMode();
        this.currentDayKey = getCurrentWeekDay();

        if (mode === "panels") this.updatePanels(frame, days);
        else this.updateCanvasMap(frame, days, mode);

        this.renderedMode = mode;
    }

    /** Mobile: one snap panel per island. Old islands, old route, narrower cards. */
    private updatePanels(frame: HTMLElement, days: DayData[]) {
        const layout = layoutMobileArchipelago(days);
        // sets island.inlandPath, so it must run before rendering
        const masterRouteD = generateSeamlessMasterRoute(layout.islands);

        const today =
            layout.islands.find(
                (isl) => isl.dayData.day === this.currentDayKey,
            ) ?? layout.islands[0];
        this.activeEventId = getActiveEventId(today.dayData);

        frame.classList.add("is-panels");
        frame.innerHTML = `<div class="island-scroller">${renderMobilePanels(
            layout,
            masterRouteD,
            this.currentDayKey,
            this.activeEventId,
        )}</div>`;

        const scroller = frame.querySelector<HTMLElement>(".island-scroller");
        if (!scroller) return;

        const scrollToToday = () => {
            const panel = scroller.querySelector<HTMLElement>(
                `.island-panel[data-day="${today.dayData.day}"]`,
            );
            if (!panel) return;
            scroller.scrollLeft =
                panel.offsetLeft -
                (scroller.clientWidth - panel.offsetWidth) / 2;
        };
        scrollToToday();
        requestAnimationFrame(scrollToToday); // layout may not be final yet
    }

    /** Desktop: the whole map on one canvas (unchanged). */
    private updateCanvasMap(
        frame: HTMLElement,
        days: DayData[],
        orientation: MapOrientation,
    ) {
        if (!frame.querySelector("#map-svg")) {
            frame.classList.remove("is-panels");
            frame.innerHTML = `<svg preserveAspectRatio="xMidYMid meet" id="map-svg"></svg>`;
        }
        const svg = frame.querySelector("#map-svg");
        if (!svg) return;

        const currentDayKey = this.currentDayKey;
        const { islands, totalWidth, totalHeight } = layoutArchipelago(
            days,
            orientation,
        );
        const masterRouteD = generateSeamlessMasterRoute(islands);

        svg.setAttribute("viewBox", `0 0 ${totalWidth} ${totalHeight}`);

        const currentIsland =
            islands.find((isl) => isl.dayData.day === currentDayKey) ||
            islands[0];
        const activeEventId = getActiveEventId(currentIsland.dayData);
        this.activeEventId = activeEventId;

        const wavePoints: Point[] =
            orientation === "horizontal"
                ? [
                      { x: 300, y: 120 },
                      { x: 900, y: 150 },
                      { x: 1400, y: 100 },
                      { x: 600, y: 820 },
                      { x: 1200, y: 800 },
                  ]
                : [
                      { x: 120, y: 100 },
                      { x: 880, y: 150 },
                      { x: 100, y: totalHeight * 0.5 },
                      { x: 900, y: totalHeight - 120 },
                  ];

        const activeIdx = activeEventId
            ? currentIsland.dayData.events.findIndex(
                  (e) => e.id === activeEventId,
              )
            : -1;
        const shipPos: Point =
            currentIsland.eventPoints[activeIdx] ?? currentIsland.entryPoint;

        // hard-coded offset is negative on narrow canvases; only draw when inside the map
        const decoShipX = totalWidth - 1900;
        const decoShip =
            decoShipX > 0
                ? `<g class="map-deko">${renderShip({ x: decoShipX, y: totalHeight - 180 })}</g>`
                : "";

        svg.innerHTML = `
        <defs>
          <radialGradient id="vignette" cx="50%" cy="50%" r="50%">
            <stop offset="65%" stop-color="#ebd8b5" stop-opacity="0" />
            <stop offset="100%" stop-color="#462c19" stop-opacity="0.5" />
          </radialGradient>
          <filter id="paper-grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="4" result="noise" />
            <feDiffuseLighting in="noise" lighting-color="#eedcba" surfaceScale="2.8" result="light">
              <feDistantLight azimuth="60" elevation="65" />
            </feDiffuseLighting>
            <feBlend mode="multiply" in="SourceGraphic" in2="light" />
          </filter>
        </defs>

        <!-- Ocean / Background -->
        <rect class="map-bg" width="${totalWidth}" height="${totalHeight}" fill="#eedcba" filter="url(#paper-grain)" />
        <rect class="map-bg" width="${totalWidth}" height="${totalHeight}" fill="url(#vignette)" style="mix-blend-mode: multiply;" />

        <!-- Decoration -->
        <g class="map-deko">${renderRhumbLines({ x: totalWidth / 2, y: totalHeight / 2 })}</g>
        <g class="map-deko">${renderCompassRose({ x: totalWidth - 90, y: 85 })}</g>
        <g class="map-deko">${renderSeaWaves(wavePoints)}</g>
        <g class="map-deko">${renderSeaMonster({ x: totalWidth - 140, y: totalHeight - 140 })}</g>
        ${decoShip}

        <!-- Sea Path -->
        <path class="map-bg" d="${masterRouteD}" fill="none" stroke="#a71d1d" stroke-width="4.5" stroke-dasharray="12, 9" stroke-linecap="round" />

        <!-- Interactive Islands and Events -->
        ${islands
            .map((isl) => {
                const isToday = isl.dayData.day === currentDayKey;
                return renderArchipelagoIsland(
                    isl,
                    isToday,
                    isToday ? activeEventId : null,
                    isl.index === islands.length - 1,
                );
            })
            .join("")}

        <!-- Flagship -->
        ${renderDockedShip(shipPos)}
      `;
    }

    // ------------------------------------------------------------------
    // Interactions
    // ------------------------------------------------------------------

    /** Bound exactly once per frame; reads this.cachedData at click time. */
    private bindInteractions() {
        const frame = this.shadow.querySelector(".parchment-frame");
        if (!frame) return;

        frame.addEventListener("click", (e: Event) => {
            const target = e.target as HTMLElement;
            const days = this.cachedData;

            const node = target.closest<HTMLElement>(".event-node");
            if (node) {
                e.stopPropagation();
                const { event, day } = this.resolveEventData(node, days);
                if (event && day) this.openEventModal(event, day.label);
                return;
            }

            const island = target.closest<HTMLElement>(".island-group");
            if (island) {
                e.stopPropagation();
                const day = days.find(
                    (d) => d.day === island.getAttribute("data-day"),
                );
                if (day?.events) {
                    this.openIslandModal(
                        day,
                        day.label,
                        this.currentDayKey,
                        this.activeEventId,
                    );
                }
            }
        });
    }

    private resolveEventData(el: HTMLElement, days: DayData[]) {
        const eventId = el.getAttribute("data-event-id");
        const dayKey = el.getAttribute("data-day");

        const day = days.find((d) => d.day === dayKey);
        const event = day?.events.find((ev) => ev.id === eventId);

        return { event, day };
    }

    // ------------------------------------------------------------------
    // Modals
    // ------------------------------------------------------------------

    private openIslandModal(
        dayData: DayData,
        dayLabel: string,
        currentDayKey: string,
        activeEventId: string | null,
    ) {
        const container = this.shadow.querySelector(".parchment-frame");
        if (!container) return;

        this.shadow.querySelector("#modal-backdrop")?.remove();

        container.insertAdjacentHTML(
            "beforeend",
            renderIslandModal(dayData, dayLabel, currentDayKey, activeEventId),
        );

        const backdrop = this.shadow.querySelector("#modal-backdrop");
        const closeBtn = this.shadow.querySelector("#modal-close-btn");
        const closeModal = () => backdrop?.remove();

        closeBtn?.addEventListener("click", closeModal);
        backdrop?.addEventListener("click", (e) => {
            if (e.target === backdrop) closeModal();
        });

        const eventCards = backdrop?.querySelectorAll<SVGElement>(
            ".event-station-card",
        );
        eventCards?.forEach((card) => {
            card.addEventListener("click", (e) => {
                e.stopPropagation();
                const eventId = card.getAttribute("data-event-id");
                const event = dayData.events.find((ev) => ev.id === eventId);
                if (!event) return;

                this.openEventModal(event, dayLabel, () => {
                    this.openIslandModal(
                        dayData,
                        dayLabel,
                        currentDayKey,
                        activeEventId,
                    );
                });
            });
        });
    }

    private openEventModal(
        event: MapEvent,
        dayLabel: string,
        onBack?: () => void,
    ) {
        const container = this.shadow.querySelector(".parchment-frame");
        if (!container) return;

        this.shadow.querySelector("#modal-backdrop")?.remove();

        container.insertAdjacentHTML(
            "beforeend",
            renderEventModal(event, dayLabel),
        );

        const backdrop = this.shadow.querySelector("#modal-backdrop");
        const closeBtn = this.shadow.querySelector("#modal-close-btn");

        const handleClose = () => {
            backdrop?.remove();
            if (onBack) onBack();
        };

        closeBtn?.addEventListener("click", handleClose);
        backdrop?.addEventListener("click", (e) => {
            if (e.target === backdrop) handleClose();
        });
    }
}
