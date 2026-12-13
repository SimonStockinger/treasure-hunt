/**
 * CSS of the mobile snap panels. Injected by PirateMapElement next to the normal
 * styles, so the horizontal scroller can never silently lose its CSS.
 */
export const mobilePanelStyles = `
.parchment-frame.is-panels {
    border-width: 4px;
    border-radius: 8px;
}

/* viewport-fixed vignette: the map looks like it is viewed through a frame */
.parchment-frame.is-panels::after {
    content: "";
    position: absolute;
    inset: 0;
    pointer-events: none;
    box-shadow: inset 0 0 55px rgba(70, 44, 25, 0.5);
}

.island-scroller {
    position: relative; /* offsetLeft of the panels is measured against this */
    display: flex;
    flex-direction: row;
    overflow-x: auto;
    overflow-y: hidden;
    padding-inline: 4%; /* next/previous island peeks in at the edges */
    scroll-snap-type: x mandatory;
    overscroll-behavior-x: contain;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
    touch-action: pan-x pan-y;
}
.island-scroller::-webkit-scrollbar {
    display: none;
}

.island-panel {
    flex: 0 0 100%; /* 100% of the padded content box */
    min-width: 0;
    scroll-snap-align: center;
    scroll-snap-stop: always;
    background-color: #eedcba;
    /* paper grain as a small tiled image (cheap while scrolling) */
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.04' numOctaves='4' stitchTiles='stitch'/%3E%3CfeDiffuseLighting lighting-color='%23eedcba' surfaceScale='2.8'%3E%3CfeDistantLight azimuth='60' elevation='65'/%3E%3C/feDiffuseLighting%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E");
}
.island-panel > svg {
    display: block;
    width: 100%;
    height: auto;
}

/* The pulse/hover scale pivots around the pin and would push the card out of the panel */
.parchment-frame.is-panels .event-node-inner,
.parchment-frame.is-panels .event-node:hover .event-node-inner,
.parchment-frame.is-panels .is-current-active .event-node-inner {
    transform: none;
    animation: none;
}
.parchment-frame.is-panels .is-current-active .event-node-inner > circle {
    transform-box: fill-box;
    transform-origin: center;
    animation: currentPulse 2.2s ease-in-out infinite alternate;
}

/* modal is centered in the viewport, not in the frame */
.parchment-frame.is-panels .parchment-modal-backdrop {
    position: fixed;
}
`;
