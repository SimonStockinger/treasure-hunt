import mapStyles from "./styles/style.css?inline";
import type { DayData, MapEvent } from "./types";
import { buildScene, type Scene } from "./engine/scene";
import {
    renderEventModal,
    renderIslandModal,
} from "./engine/rendering/modalRenderer";
import {
    DEFAULT_CONFIG,
    parseViewName,
    parseViewSetting,
    resolveView,
    type ResolvedView,
    type ViewConfig,
} from "./views/resolveView";
import type { ViewSetting } from "./views/types";

/**
 * <treasure-hunt> — renders a week schedule as a pirate map.
 *
 * Attributes:
 *   src           URL of the schedule JSON (alternatively set the `data` property)
 *   view          auto (default) | map | scroll-x | scroll-y
 *   mobile-view   view used by "auto" below the breakpoint (default scroll-x)
 *   desktop-view  view used by "auto" at/above the breakpoint (default map)
 *   breakpoint    container width in px (default 800)
 *   scroll        scroll-y only: page (default) | contained
 *   max-height    height of the contained window, any CSS length (default 80vh)
 *   orientation   deprecated alias of view (horizontal | vertical | panels)
 */
export class PirateMapElement extends HTMLElement {
    static get observedAttributes() {
        return [
            "src",
            "view",
            "orientation",
            "mobile-view",
            "desktop-view",
            "breakpoint",
            "scroll",
            "max-height",
        ];
    }

    private shadow: ShadowRoot;
    private frame: HTMLElement;
    private days: DayData[] | null = null;
    private scene: Scene | null = null;
    private rendered: ResolvedView | null = null;
    private resizeObserver: ResizeObserver | null = null;
    private observedWidth = -1;
    private resizeFrame = 0;
    private loadId = 0;
    private clock: number | null = null;
    private onVisibility = () => {
        if (document.visibilityState === "visible") this.tick();
    };

    constructor() {
        super();
        this.shadow = this.attachShadow({ mode: "open" });
        this.shadow.innerHTML = `<style>${mapStyles}</style><div class="parchment-frame"></div>`;
        this.frame = this.shadow.querySelector<HTMLElement>(".parchment-frame")!;
        this.bindInteractions();
    }

    // ------------------------------------------------------------------
    // Public API
    // ------------------------------------------------------------------

    /** Schedule data; setting it renders immediately (and cancels a pending src load). */
    get data(): DayData[] | null {
        return this.days;
    }
    set data(value: DayData[] | null) {
        this.loadId++;
        this.days = value;
        this.refresh(true);
    }

    get view(): ViewSetting {
        return this.readConfig().view;
    }
    set view(value: ViewSetting) {
        this.setAttribute("view", value);
    }

    async loadData(url: string) {
        const id = ++this.loadId;
        try {
            const response = await fetch(url);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const json = await response.json();
            if (id !== this.loadId) return; // a newer src/data won
            this.days = json;
            this.refresh(true);
        } catch (err) {
            if (id === this.loadId) {
                console.error("Fehler beim Laden der Schatzkarte:", err);
            }
        }
    }

    // ------------------------------------------------------------------
    // Lifecycle
    // ------------------------------------------------------------------

    connectedCallback() {
        // src is loaded by attributeChangedCallback, which also fires for initial attributes
        this.resizeObserver?.disconnect();
        this.resizeObserver = new ResizeObserver(([entry]) => {
            // Only the width matters (the height is our own output). The work is
            // deferred to the next frame: changing the size inside the callback
            // triggers "ResizeObserver loop completed with undelivered notifications".
            const width = Math.round(entry.contentRect.width);
            if (width === this.observedWidth) return;
            this.observedWidth = width;
            cancelAnimationFrame(this.resizeFrame);
            this.resizeFrame = requestAnimationFrame(() => this.refresh());
        });
        this.resizeObserver.observe(this);

        // the active event (and the ship) moves with the clock
        this.clock = window.setInterval(() => this.tick(), 60_000);
        document.addEventListener("visibilitychange", this.onVisibility);

        this.refresh(true);
    }

    disconnectedCallback() {
        this.resizeObserver?.disconnect();
        this.resizeObserver = null;
        this.observedWidth = -1;
        cancelAnimationFrame(this.resizeFrame);
        if (this.clock !== null) window.clearInterval(this.clock);
        this.clock = null;
        document.removeEventListener("visibilitychange", this.onVisibility);
    }

    attributeChangedCallback(name: string, oldValue: string | null, newValue: string | null) {
        if (oldValue === newValue) return;
        switch (name) {
            case "src":
                if (newValue) this.loadData(newValue);
                return;
            case "max-height":
                if (newValue) this.frame.style.setProperty("--treasure-hunt-max-height", newValue);
                else this.frame.style.removeProperty("--treasure-hunt-max-height");
                return;
            default:
                this.refresh(true);
        }
    }

    // ------------------------------------------------------------------
    // Rendering
    // ------------------------------------------------------------------

    private readConfig(): ViewConfig {
        const breakpoint = Number(this.getAttribute("breakpoint"));
        return {
            view:
                parseViewSetting(this.getAttribute("view")) ??
                parseViewSetting(this.getAttribute("orientation")) ??
                DEFAULT_CONFIG.view,
            mobileView:
                parseViewName(this.getAttribute("mobile-view")) ?? DEFAULT_CONFIG.mobileView,
            desktopView:
                parseViewName(this.getAttribute("desktop-view")) ?? DEFAULT_CONFIG.desktopView,
            breakpoint: breakpoint > 0 ? breakpoint : DEFAULT_CONFIG.breakpoint,
            scroll: this.getAttribute("scroll") === "contained" ? "contained" : "page",
        };
    }

    /**
     * Redraws when the day or the active event changed since the last render.
     * Keeps the scroll position, and waits while a modal is open.
     */
    private tick() {
        if (!this.days || !this.scene || !this.rendered) return;
        const next = buildScene(this.days);
        if (
            next.todayKey === this.scene.todayKey &&
            next.activeEventId === this.scene.activeEventId
        ) {
            return;
        }
        if (this.shadow.querySelector("#modal-backdrop")) return; // try again next minute

        this.scene = next;
        this.rendered.view.render(this.frame, next, { revealToday: false });
    }

    /**
     * Re-renders when forced or when the resolved view changes. Otherwise only
     * forwards the resize, so the scroll position survives (mobile browsers
     * resize constantly while the address bar collapses).
     */
    private refresh(force = false) {
        if (!this.days || !this.isConnected) return;

        const width = this.getBoundingClientRect().width || window.innerWidth;
        const next = resolveView(this.readConfig(), width);

        if (!force && this.rendered?.key === next.key) {
            this.rendered.view.resize?.(this.frame);
            return;
        }

        this.scene = buildScene(this.days);
        this.frame.dataset.view = next.name;
        next.view.render(this.frame, this.scene, { revealToday: true });
        this.rendered = next;
    }

    // ------------------------------------------------------------------
    // Interactions (bound once; work for every view via data attributes)
    // ------------------------------------------------------------------

    private bindInteractions() {
        this.frame.addEventListener("click", (e: Event) => {
            const scene = this.scene;
            if (!scene) return;
            const target = e.target as Element;

            const node = target.closest<HTMLElement>(".event-node");
            if (node) {
                e.stopPropagation();
                const day = scene.week.find((d) => d.day === node.dataset.day);
                const event = day?.events.find((ev) => ev.id === node.dataset.eventId);
                if (day && event) this.openEventModal(event, day.label);
                return;
            }

            const island = target.closest<HTMLElement>(".island-group");
            if (island) {
                e.stopPropagation();
                const day = scene.week.find((d) => d.day === island.dataset.day);
                if (day) this.openIslandModal(day, scene);
            }
        });
    }

    // ------------------------------------------------------------------
    // Modals
    // ------------------------------------------------------------------

    /** Inserts a modal and wires close button + backdrop click. */
    private showModal(html: string, onClose?: () => void): HTMLElement | null {
        this.shadow.querySelector("#modal-backdrop")?.remove();
        this.frame.insertAdjacentHTML("beforeend", html);

        const backdrop = this.shadow.querySelector<HTMLElement>("#modal-backdrop");
        const close = () => {
            backdrop?.remove();
            onClose?.();
        };
        this.shadow.querySelector("#modal-close-btn")?.addEventListener("click", close);
        backdrop?.addEventListener("click", (e) => {
            if (e.target === backdrop) close();
        });
        return backdrop;
    }

    private openIslandModal(dayData: DayData, scene: Scene) {
        const backdrop = this.showModal(
            renderIslandModal(dayData, dayData.label, scene.todayKey, scene.activeEventId),
        );

        backdrop?.querySelectorAll<SVGElement>(".event-station-card").forEach((card) => {
            card.addEventListener("click", (e) => {
                e.stopPropagation();
                const event = dayData.events.find((ev) => ev.id === card.dataset.eventId);
                if (!event) return;
                // closing the event modal returns to the island modal
                this.openEventModal(event, dayData.label, () =>
                    this.openIslandModal(dayData, scene),
                );
            });
        });
    }

    private openEventModal(event: MapEvent, dayLabel: string, onBack?: () => void) {
        this.showModal(renderEventModal(event, dayLabel), onBack);
    }
}
