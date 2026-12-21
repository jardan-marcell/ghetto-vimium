# Ghetto Vimium

A lightweight, privacy-first Vim-style keyboard navigation extension for Firefox (Manifest V3). Built with 100% vanilla JavaScript, HTML, and CSS — zero external dependencies, zero network calls, and zero telemetry.

## Default Keybindings

All keybindings can be remapped, unbound, or reset on the Settings screen (click the toolbar icon to open it).

| Category | Key | Action |
| :--- | :--- | :--- |
| **Link Hints** | `f` | Click / focus visible element in current tab |
| | `F` | Open link in new background tab |
| | `af` | Open link in new active (foreground) tab |
| **Scrolling** | `j` / `k` | Scroll down / up by configured step (default `80px`) |
| | `h` / `l` | Scroll left / right by configured step |
| | `d` / `u` | Scroll half-page down / up |
| | `gg` / `G` | Jump to top / bottom of page |
| **Tabs & History** | `J` / `K` | Previous / next tab (wraps around current window) |
| | `x` | Close current tab |
| | `X` | Reopen most recently closed tab |
| | `t` | Open a new blank tab |
| | `T` | Open-tab switcher (search all windows; `Up`/`Down` or `Ctrl+j`/`k`, `Enter`, `Esc`) |
| | `H` / `L` | History back / forward |
| | `r` | Reload current page |
| **Modes & Search** | `i` | Insert / pass-through mode (`Esc` exits) |
| | `/` | Smart-case wrapping in-page search (`Enter` confirms, `Esc` cancels) |
| | `n` / `N` | Next / previous search match |

Hint characters default to `sadfjklewcmpgh` with shortest prefix-free codes and auto-activation on a unique match. Shortcuts automatically pause in text inputs, textareas, selects, and `contentEditable` elements (`Esc` blurs the field).

## Security & Privacy

- **Minimal permissions**: only `storage`, `tabs`, and `sessions`. No `history`, `bookmarks`, clipboard, or `web_accessible_resources`.
- **Zero data collection**: declares `data_collection_permissions.required: ["none"]` and uses `browser.storage.local` exclusively (no cloud sync, no network requests).
- **Closed Shadow DOM isolation**: hints, HUD, search bar, and the open-tab switcher render inside a `mode: "closed"` shadow root using only DOM APIs (`createElement` / `textContent`) — no `innerHTML`, `eval`, or `new Function`.
- **Strict boundary validation**:
  - Background handlers verify `sender.id === browser.runtime.id`, message shape, action allowlist, and `http:`/`https:` URL schemes.
  - Content scripts ignore untrusted synthetic keyboard events (`!event.isTrusted`).
  - JSON settings imports enforce a 32 KB limit, reject prototype-pollution keys (`__proto__`, `constructor`, `prototype`), reject unknown properties, and validate every field.
- **Strict CSP**: `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; object-src 'none';`
- **Firefox sandbox note**: Firefox blocks all extensions from running on privileged pages (`about:*`, `addons.mozilla.org`, and restricted browser views).

## Loading in Firefox

### Temporary install (development / quick testing)
1. Open Firefox and navigate to `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on...**.
3. Select `manifest.json` from this repository.
4. Click the **Ghetto Vimium** toolbar icon anytime to open the Keybinds & Settings screen.

### Permanent private install
Firefox requires signed XPI files for permanent installation in standard release builds. You can zip the extension files (`manifest.json`, `icons/`, `shared/`, `background/`, `content/`, `options/`) and submit it as an **unlisted (self-distributed)** add-on on [addons.mozilla.org](https://addons.mozilla.org/developers/) to receive a signed `.xpi` for private use.

## Running Tests

Requires Node.js 18+ (no `npm install` needed):

```sh
node tests/run-tests.mjs
```

The test suite verifies keybind tokenizing/parsing/matching/conflict detection, prefix-free hint generation, URL scheme filtering, strict JSON import validation, `manifest.json` permissions/CSP/references, and a static security scan across all extension files.
