[![](https://img.shields.io/github/release/VitisEK/uv-risk-card/all.svg?style=for-the-badge)](https://github.com/VitisEK/uv-risk-card/releases)
[![hacs_badge](https://img.shields.io/badge/HACS-Default-41BDF5.svg?style=for-the-badge)](https://github.com/hacs/integration)
[![](https://img.shields.io/github/license/VitisEK/uv-risk-card?style=for-the-badge)](LICENSE)
[![](https://img.shields.io/badge/MAINTAINER-%40VitisEK-red?style=for-the-badge)](https://github.com/VitisEK)
[![](https://img.shields.io/badge/GitHub%20Sponsors-SUPPORT-EA4AAA?style=for-the-badge&logo=githubsponsors&logoColor=white)](https://github.com/sponsors/VitisEK)
[![](https://img.shields.io/badge/COMMUNITY-FORUM-success?style=for-the-badge)](https://community.home-assistant.io)

# UV Risk Card (Home Assistant)

A Lovelace custom card that visualizes the UV Index as a **triangle gauge** with **risk text** (EN/CZ) and a built-in **GUI editor**.

![UV Risk Card](images/screenshot.png)

## Features

- Triangle gauge with banded fill
- **Real gaps** between bands (`gap`)
- Configurable geometry: `svg_height`, `gauge_min_width`, `base_scale`, `pad`, `outline_width`
- Risk text and color based on configurable `thresholds`
- i18n: `language: auto|en|cs` (auto uses Home Assistant locale)
- Built-in card editor (no YAML-only workflow)

## Installation

### HACS (recommended)

1. HACS → **Frontend** → **Custom repositories**
2. Add your GitHub repo URL and select **Lovelace**
3. Install **UV Risk Card**
4. Reload resources (or restart Home Assistant)

Then add the resource:

- **Settings → Dashboards → Resources → Add resource**
- URL: `/hacsfiles/uv-risk-card/uv-risk-card.js`
- Type: **JavaScript Module**

### Manual

1. Copy `uv-risk-card.js` to:
   - `/config/www/uv-risk-card.js`
2. Add the resource:

- URL: `/local/uv-risk-card.js`
- Type: **JavaScript Module**

## Usage

### Minimal

```yaml
type: custom:uv-risk-card
entity: sensor.uv_index
```

### Example with options

```yaml
type: custom:uv-risk-card
name: UV Index
entity: sensor.uv_index
attribute: uv_index     # optional
min: 0
max: 12
segments: 12
decimals: 1
gap: 2
svg_height: 160
gauge_min_width: 280
base_scale: 1
pad: 4
outline_width: 1
language: auto
show_name: true
show_risk: true
colors:
  low: "#2e7d32"
  moderate: "#fbc02d"
  high: "#fb8c00"
  very_high: "#e53935"
  extreme: "#8e24aa"
  off: "#bdbdbd"
thresholds:
  - max: 2
    key: low
  - max: 5
    key: moderate
  - max: 7
    key: high
  - max: 10
    key: very_high
  - max: 99
    key: extreme
```

## Configuration

| Key | Type | Default | Description |
|---|---:|---:|---|
| `entity` | string | **required** | UV entity (usually a `sensor.*`). |
| `attribute` | string | — | Optional attribute name if the value is in attributes. |
| `name` | string | `UV Index` / `UV index` | Card title (depends on language). |
| `min` | number | `0` | Minimum value for the scale. |
| `max` | number | `12` | Maximum value for the scale. Must be `> min`. |
| `segments` | integer | `12` | Number of triangle bands. |
| `decimals` | integer | `0` | Decimal places shown for the value. |
| `gap` | number | `2` | Gap in px between triangle bands. |
| `svg_height` | integer | `160` | Triangle SVG height in px. |
| `gauge_min_width` | integer | `260` | Minimum width of the gauge column in px. |
| `base_scale` | number | `1` | Triangle base width scale (0.4–1). |
| `pad` | integer | `4` | Inner padding in px (shrinks the triangle inside its viewBox). |
| `outline_width` | number | `1` | Outline stroke width in px. |
| `language` | string | `auto` | `auto`, `en`, or `cs`. |
| `show_name` | boolean | `true` | Show card title. |
| `show_risk` | boolean | `true` | Show risk label + risk text. |
| `colors` | object | see below | Colors for each risk bucket + `off`. |
| `thresholds` | list | see below | Risk thresholds (sorted by `max`). Each item uses `max` (≤) and `key`. |

### Defaults

**Colors**
```yaml
colors:
  low: "#2e7d32"
  moderate: "#fbc02d"
  high: "#fb8c00"
  very_high: "#e53935"
  extreme: "#8e24aa"
  off: "#bdbdbd"
```

**Thresholds**
```yaml
thresholds:
  - max: 2
    key: low
  - max: 5
    key: moderate
  - max: 7
    key: high
  - max: 10
    key: very_high
  - max: 99
    key: extreme
```

## How value is read

The card tries, in order:

1. `attribute:` from config (if provided)
2. Numeric `state`
3. Common attribute keys: `uv_index`, `uv`, `uvi`, `uvIndex`
4. Extract a number from strings like `"6 UVI"`

If nothing numeric is found, it falls back to `0`.

## Troubleshooting

- **Card not loading**: check **Settings → Dashboards → Resources** and make sure the URL and type (**JavaScript Module**) are correct.
- **Nothing renders / console errors**: open browser devtools and verify the resource is actually downloaded (Network tab).
- **Value always 0**: confirm your entity provides a numeric `state` or set `attribute:` to the correct attribute name.
- **Bands look “squeezed”**: lower `gap` or increase `svg_height` / `segments`.

## License

---

### Changelog

- **v1.17**
  - GUI: `svg_height`, `gauge_min_width`, `base_scale`, `pad`, `outline_width`
  - Real band gaps + transparent uncolored bands
  - Triangle outline width control and sizing tweaks
