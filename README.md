# treasure-map

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

---

_treasure-map_ is a dynamic pirate-themed schedule-rendering-engine.
**Author:** [Simon Stockinger](https://github.com/simonstockinger)

---

## Contents

- [Overview](#Overview)
- [Features](#features)
- [Installation](#Installation)
- [Usage](#usage)
- [Releases](#releases)
- [Documentation](#documentation)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)

## Overview

### JSON Format

```
[ # Array containging wekkdays data
    { # Data of single week day
        "day": "Mo", # {Mo, Di, Mi, Do, Fr, Sa, So}
        "label": {string},
        "terrain": "sandbank",
        "events": [ # Array containing events of the day
            {
                "id": "mo-1",
                "title": "{string}",
                "time": "{start - end}",
                "location": "{string",
                "description": "https://maps.app.goo.gl/hzXJ4TAwE2TeKBtQ7"
            },
            {
                "id": "mo-3",
                "title": "Essen im Vogelbräu",
                "time": "16:30 - 18:30",
                "location": "Vogelbräu",
                "description": "Yammy"
            },
            {
                "id": "mo-4",
                "title": "Bartour",
                "time": "19:30 - Open End",
                "location": "Treffpunkt: Vogelbräu",
                "description": "",
                "isMainEvent": true
            }
        ]
    },
    ...
]
```

See [example.json](/public/example.json) for further reference.

## Features

### Topic

| Feature      | Description |
| ------------ | ----------- |
| **Features** | ...         |

## Installation

**Prerequisites:**

### Package Managers

:

## Usage

Load the bundle and place the element anywhere on the page. It fills the width of its container.

```html
<script type="module" src="treasure-hunt.es.js"></script>

<treasure-hunt src="./week.json"></treasure-hunt>
```

### View modes

| `view`           | Description                                                                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `auto` (default) | Picks a mode from the **container** width: `desktop-view` at/above `breakpoint`, otherwise `mobile-view`. Re-evaluated whenever the container resizes. |
| `map`            | Landscape map, the whole week at a glance.                                                                                                       |
| `scroll-x`       | Continuous map that scrolls horizontally and snaps to one island per screen. Opens at today's island.                                            |
| `scroll-y`       | Map that scrolls vertically. Wide containers get the organic archipelago, narrow ones a compact column of islands.                                 |

### Attributes

| Attribute      | Values                         | Default    | Description                                                                 |
| -------------- | ------------------------------ | ---------- | --------------------------------------------------------------------------- |
| `src`          | URL                            |            | Schedule JSON (see [JSON Format](#json-format)).                             |
| `view`         | `auto` `map` `scroll-x` `scroll-y` | `auto` | View mode.                                                                  |
| `mobile-view`  | `map` `scroll-x` `scroll-y`    | `scroll-x` | Mode used by `auto` below the breakpoint.                                   |
| `desktop-view` | `map` `scroll-x` `scroll-y`    | `map`      | Mode used by `auto` at/above the breakpoint.                                |
| `breakpoint`   | number (px)                    | `800`      | Container width separating narrow from wide.                                |
| `scroll`       | `page` `contained`             | `page`     | `scroll-y` only: scroll with the page, or inside a window on the map.       |
| `max-height`   | CSS length                     | `80vh`     | Height of the `contained` window. Also settable via `--treasure-hunt-max-height`. |

`orientation="horizontal|vertical|panels"` from earlier versions still works as an alias of `view`.

### Examples

```html
<!-- landscape map on desktop, vertical list-like map on phones -->
<treasure-hunt src="week.json" mobile-view="scroll-y"></treasure-hunt>

<!-- always a vertically scrolling map inside a 600px window -->
<treasure-hunt src="week.json" view="scroll-y" scroll="contained" max-height="600px"></treasure-hunt>

<!-- always the horizontal island carousel -->
<treasure-hunt src="week.json" view="scroll-x"></treasure-hunt>
```

### JavaScript API

```js
const map = document.querySelector("treasure-hunt");
map.data = [{ day: "Mo", label: "Montag", events: [] }]; // instead of src
map.view = "scroll-y";
```

## Releases

### Pre-built Binaries

Download from the [releases page](https://github.com/SimonStockinger/<REPOSITORY>/releases):
See [CHANGELOG](<>) for the major changes in each release.

| Platform                    | Binary      |
| --------------------------- | ----------- |
| Linux x86_64                | `<release>` |
| Linux ARM64                 | `<release>` |
| macOS x86_64                | `<release>` |
| macOS ARM64 (Apple Silicon) | `<release>` |
| Windows x86_64              | `<release>` |

**macOS binaries** are signed with Developer ID and notarized by Apple.

### Building from Source

```bash

```

Artifacts are output to `target/release-artifacts/`.

## Documentation

### Architecture

```
src/
  PirateMapElement.ts   custom element: attributes, data loading, view selection, clicks, modals
  views/                one module per rendering technique, selected by resolveView.ts
    canvasView.ts       organic archipelago on one SVG  (map, wide scroll-y)
    stripView.ts        compact islands on a scrolling strip (scroll-x, narrow scroll-y)
  engine/
    scene.ts            normalized week, today, active event (shared by all views)
    layout/             island placement: archipelagoLayout, stripLayout, compactCard
    rendering/          islands, event cards, routes, terrain/decoration, modals
  styles/               map.css (base), views.css (view modes), modal.css
```

Adding a view mode = one new `MapView` in `src/views/` plus a case in `resolveView.ts`.

## Roadmap

**Completed**

- [x] ...

**Planned**

- [ ] ...

## Contributing

### Contact

## Acknowledgements

### Assets

**AI Disclaimer**
Assets such as SVGs were partially created using LLMs (Gemini, Claude Code).

**References to used thord-party assets**

- Pirate Ship: https://www.svgrepo.com/svg/275524/pirate-ship
- Crossbones Flag: https://www.svgrepo.com/svg/245905/jolly-roger-piracy
- Skull: https://www.svgrepo.com/svg/245915/skull-and-bones-poison
- Chest: https://www.svgrepo.com/svg/245917/chest
- Treasure Chest: https://www.svgrepo.com/svg/245916/chest-treasure
- Sword: https://www.svgrepo.com/svg/245907/sword
- Hook: https://www.svgrepo.com/svg/245906/hook
- Rum: https://www.svgrepo.com/svg/245913/rum
- Barrel: https://www.svgrepo.com/svg/245897/barrel
- Message in a Bottle: https://www.svgrepo.com/svg/245902/message-in-a-bottle
- Parrot: https://www.svgrepo.com/svg/245910/parrot
- Pirate: https://www.svgrepo.com/svg/245911/pirate
- Dead Pirate: https://www.svgrepo.com/svg/245909/pirate
- Bag: https://www.svgrepo.com/svg/245918/money-bag-poor
- Treasure Map: https://www.svgrepo.com/svg/245914/treasure-map

- Swordfish: https://www.svgrepo.com/svg/10999/swordfish
- Helm: https://www.svgrepo.com/svg/10997/helm

## License

Copyright (c) Simon Stockinger. See [MIT-LICENSE.txt](LICENSE) for details.
