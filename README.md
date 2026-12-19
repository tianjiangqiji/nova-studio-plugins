# Nova Studio Plugins

**English** · [简体中文](README.zh-CN.md)

Provider & video plugin packs and developer guidelines for [Nova Studio](https://github.com/tianjiangqiji/nova-image-studio).

Nova Studio supports **built-in/sponsor text & image model providers**, **plugin-based video workbenches**, and **unified multi-capability packs** (`text` + `image` + `video`) across three packaging forms:

### 1. Single-File Provider / Sponsor Mode (`text` / `image` only)
Only **1 `manifest.json` file** (no `index.js`, `ui.schema.json`, or `provider.json` needed). Appears automatically under **Built-in Providers** (`内置供应商`) in **Settings → Models**, where users simply fill in their API Key (no redundant Key box appears in Settings → Plugins).
```
my-provider/
└── manifest.json      # Metadata, defaultBaseUrl, host allowlist, sponsor card, presets & rules
```

### 2. Minimal JS Driver Mode (Recommended for Video / Multi-Capability)
Only **1 manifest file + 1 pure JS driver file**. No tedious `ui.schema.json` or `provider.json` needed. The UI is synthesized automatically by the backend without front-end intrusion; declare `"capabilities": ["text", "image", "video"]` to expose one unified provider across Chat, Image Generation, and Video.
```
my-plugin/
├── manifest.json      # Metadata, capabilities, models, durations/aspect ratios, allowed hosts
├── index.js           # Pure JS driver: build submit, query status, parse results
└── fixtures/          # Offline contract fixtures (recommended)
```

### 3. Classic Declarative Mode (Supported)
```
my-plugin/
├── manifest.json      # Metadata
├── ui.schema.json     # Custom form layout
├── provider.json      # Template-based request and extraction definitions
└── fixtures/          # Offline fixtures
```

## What's in here

| Directory | Format | Description |
| --- | --- | --- |
| [`88api/`](88api/) | Minimal Two-File | **Sponsor pack** (text + image + video): 88API Token Aggregation Platform, operated by a Hong Kong company, with high-quality DeepSeek compute and leading multi-model APIs. [Exclusive sign-up bonus credit](https://88api.net/register?aff=90gU) · [API Base URL](https://api.88api.net). |
| [`infistar/`](infistar/) | Single-File Provider | **Sponsor pack** (text + image): Infistar gateway aggregating 200+ models, preset with GPT-6.2 / Claude 5.5 / Gemini 4 / Grok / DeepSeek / Qwen / GLM and GPT Image 2.6 / Nano Banana 2.1 / Grok Imagine / Seedream image models. |
| [`orcarouter/`](orcarouter/) | Single-File Provider | **Official built-in sponsor pack** (text + image). Ships inside the Nova Studio Docker image. [Referral sign-up / Get a Key](https://www.orcarouter.ai/ref/ref_e5d3f1237deee083dd71). |
| [`_template-provider/`](_template-provider/) | Single-File Provider | **Built-in / sponsor provider template** (`text` & `image`). Single `manifest.json` with sponsor banner & `modelRules`. |
| [`_template-video/`](_template-video/) | Two-File Driver | **Official recommended video template**. Pure JS driver, auto UI synthesis. Copy it to start. |
| [`sora/`](sora/) | Two-File Driver | **OpenAI Sora production plugin**. Clean JS driver with full fixtures. |
| [`ccode/`](ccode/) | JS driver with explicit UI schema | **Ccode 2.2.0** supports text, images and 14 video models. Includes timelines, task-based extensions and draft upgrades. |
| [`_example-video/`](_example-video/) | Declarative | Classic 3-JSON declarative template. |

> Directories prefixed with `_` are automatically ignored by the host during scanning.

## Installing

Installing a plugin means **placing a directory in the host's `backend/plugins/` folder**, done by an admin on the server. The host UI can only list what's installed and let each user fill in their own credentials; it cannot install or remove plugins.

The whole collection:

```bash
cd /path/to/nova-image-studio/backend/plugins
git clone https://github.com/tianjiangqiji/nova-studio-plugins.git .
```

Just one plugin (sparse checkout):

```bash
cd /path/to/nova-image-studio/backend/plugins
git clone --filter=blob:none --sparse https://github.com/tianjiangqiji/nova-studio-plugins.git tmp
cd tmp && git sparse-checkout set some-plugin && mv some-plugin .. && cd .. && rm -rf tmp
```

Or the simplest way — download the zip and drag the plugin directory into `backend/plugins/`.

**Docker deployment**: the compose file mounts `./plugins` over the in-image plugins dir, so clone the whole collection directly as that folder — the host silently skips files and dirs starting with `.` or `_` (`.git`, `_template-*`), so nothing needs pruning:

```bash
mkdir -p data
git clone --depth 1 https://github.com/tianjiangqiji/nova-studio-plugins.git plugins
# update later: cd plugins && git pull && docker compose restart
```

**No backend restart needed**: hit Reload under Settings → Plugins and the host rescans the directory.

## Writing a plugin

- **Text / image provider or sponsor pack**: copy `_template-provider` to `my-provider` and follow [`_template-provider/README.md`](_template-provider/README.md).
- **Video or multi-capability pack**: copy `_template-video` (JS driver) or `_example-video` (3-JSON declarative) to `my-plugin`.

```bash
cp -r _template-provider my-provider   # Text/image provider only
# or
cp -r _template-video my-plugin        # Video or text/image/video combined
```

### Customizing Built-in Providers & Sponsor Cards in `manifest.json`

When a plugin declares `capabilities` (e.g. `["text", "image"]` or `["text", "image", "video"]`, or `kind: "provider"`) with `credential.defaultBaseUrl`, the host renders two customizable UI regions inside **Settings → Models**:

1. **Capability Routing**:
   - **`text` / `image` only**: shown only under **Built-in Providers** (`内置供应商`) in Model Settings; no redundant key input is shown in **Settings → Plugins**. Models can be pre-populated or synced via `/v1/models`.
   - **Includes `video`**: text & image models are added in Model Settings, while the dedicated **Video API Key** input lives under **Settings → Plugins** (automatically noted in the banner).

2. **Top Selection Card ("内置供应商")**:
   - `manifest.name` → card title (top-left)
   - `manifest.sponsor.badge` → badge pill (top-right, e.g. `"Official"`, `"Sponsor"`)
   - `manifest.description` → short summary (clamped to 2 lines)
   - `manifest.capabilities` → capability pills (Text / Image / Video)

3. **Bottom Sponsor Intro Banner (below the selection row)** (configured via `manifest.sponsor`):
   - `manifest.name` + `manifest.sponsor.badge` → banner title & badge (plus automatic video-key reminder pill when `"video"` is in `capabilities`)
   - `manifest.sponsor.links` → top-right external links (`[{ "label", "url" }]`)
   - `manifest.sponsor.summary` → main intro paragraph
   - `manifest.sponsor.highlights` → bullet points (`string[]`)
   - `manifest.sponsor.perks` → highlighted bottom bar: plain string or `{ title, description, code, url }`

4. **Base URL Edit Permission (`credential.baseUrlEditable`)**:
   - **Locked by default**: whenever `credential.defaultBaseUrl` is set, `credential.baseUrlEditable` defaults to **`false`**. The Base URL field is read-only in both Model Settings and Plugin Settings, and backend save/task validation rejects modified URLs.
   - **Allow editing**: explicitly set `"baseUrlEditable": true` inside `manifest.credential` and include all allowed hostnames in `permissions.hosts`.
   - **Global env lock**: `NOVA_LOCK_PROVIDERS=true` in `backend/.env` forces all provider URLs read-only and blocks custom external URLs globally.

5. **Preset Models & `/v1/models` Rules (`manifest.provider`)**:
   - `provider.defaultKind` (`openai-compatible` / `google-gemini` / `anthropic`) and `provider.listProtocol` (`openai` / `google` / `anthropic`)
   - `provider.presetModels`: pre-populated text/image models with protocols, `maxRefImages`, `maxOutputSize`, and `supportsAdvancedParams`
   - `provider.modelRules`: regex rules (`match`) applied during `/v1/models` sync to assign `uses`, protocol, or `ignore: true`.

Then follow [`_example-video/README.md`](_example-video/README.md) (for declarative mode) or [`_template-video/README.md`](_template-video/README.md). Start by
setting `manifest.json`'s `id` to `my-plugin` — **the `id` must match the directory name**. The core
idea in one line: **don't write rules, write facts.**

An upstream usually exposes a pile of model IDs that are really combinations of a few dimensions
(tier × resolution). List every combination that actually exists as one `variant` row:

```json
"variants": [
  { "model": "h3-standard-768p",  "tier": "standard", "resolution": "768P" },
  { "model": "h3-standard-1080p", "tier": "standard", "resolution": "1080P" },
  { "model": "h3-lite-768p",      "tier": "lite",     "resolution": "768P" }
]
```

From that table alone the host works out which model ID to submit, which resolutions remain once Lite
is picked, and where to land a value that stopped existing after switching tiers. In the example above
Lite has no 1080P, so selecting Lite leaves a single resolution option which then hides itself — none
of that requires you to write a condition.

## Optional advanced video controls

Upgrade both the OSS frontend and backend before installing Ccode 2.2.0. These extensions use `apiVersion: 1`, but older hosts reject unknown field types. Existing plugins can keep their current schemas.

Add controls to `manifest.json` under `features.customControls`, or use `fields` in an explicit `ui.schema.json`. Set `advanced: true` to group switches, selectors or text inputs in the advanced panel. The first regular `textarea` is the main prompt. The host validates visible fields and passes their values to `ctx.fields`.

```json
[
  { "key": "seed", "label": "Seed", "type": "integer", "min": 0, "max": 2147483647 },
  { "key": "sound", "label": "Generate audio", "type": "switch", "advanced": true, "default": true },
  { "key": "soundPrompt", "label": "Sound effects", "type": "textarea", "advanced": true, "showIf": { "sound": [true] } },
  { "key": "layout", "label": "Shot layout", "type": "select", "advanced": true, "default": "single",
    "options": [{ "value": "single", "label": "Single" }, { "value": "cuts", "label": "Scenes" }, { "value": "timeline", "label": "Keyframes" }] },
  { "key": "shots", "label": "Scene", "type": "scenes", "min": 4, "max": 30, "maxCount": 10, "required": true, "showIf": { "layout": ["cuts"] } },
  { "key": "frames", "label": "Keyframe", "type": "keyframes", "durationField": "seconds", "required": true, "showIf": { "layout": ["timeline"] } }
]
```

- `integer` keeps zero and omits an empty optional value. `scenes` and `keyframes` both supply ordered `{ prompt, time }[]` entries. Scene times are integer durations in seconds. Keyframe times are nonnegative, strictly increasing and below the value of `durationField`. Map `time` to the upstream duration or timestamp in the driver.
- `showIf` includes a field and `hideIf` excludes it. A condition matches when every key matches one of its listed values. Matching `rules` apply in order and can override `required`, `maxLength`, media `maxCount`, `extensions`, `maxBytes` or `durationLimit`. For example, `{"when":{"tier":["short"]},"durationLimit":{"minSeconds":3,"maxSeconds":30}}` limits individual clips. Add `maxTotalSeconds` for a slot-wide cap. A prompt rule can use `"$media.lastFrame": [0]` to detect an empty last-frame slot.
- A `task-id` field accepts a manual ID or a completed result from the same plugin and model. Return the upstream `taskId` on each eligible asset. Set `lastFrameUrl` to an HTTP or HTTPS image URL for a last-frame link.
- Declare `upgrade` in the schema or `features.upgrade` in a two-file plugin. `when` selects eligible drafts, `target` overrides facets, and `idField` must name a `text` field visible at the target. `carryFields` selects the original fields to keep alongside target defaults. Return `draftTaskId` on the asset and optionally `upgradeExpiresAt` as an ISO date or Unix timestamp in seconds or milliseconds. Otherwise the host adds `validHours` to the completion time. The host requests confirmation and checks local history for pending or successful upgrades. The upstream enforces expiry and single use.

```json
{
  "upgrade": {
    "when": { "resolution": ["480P"] },
    "target": { "resolution": "1080P" },
    "idField": "draftTaskId",
    "carryFields": ["prompt", "seconds", "aspectRatio"],
    "validHours": 168
  }
}
```

Read `ctx.fields.draftTaskId` in `buildSubmit` and send only the parameters required by the upgrade endpoint. Declarative plugins can map the same asset properties to response paths in `provider.json` under `poll.result.assets[]`. See the [Ccode schema](ccode/ui.schema.json) and [driver](ccode/index.js) for a complete example.

## Verification: confirm the plugin is right without spending credits

Run the host's verifier with `NOVA_PLUGINS_DIR` pointed at this repository:

```bash
git clone https://github.com/tianjiangqiji/nova-image-studio.git
NOVA_PLUGINS_DIR=/path/to/nova-studio-plugins \
  node nova-image-studio/backend/plugin-runtime/verify.js
```

It does two things:

1. **Structural validation** — missing fields, wrong types, a `variant` missing one of the facets, a
   model ID never declared in `manifest.models`: each is reported with its exact path.
2. **Contract cases** — every case under `fixtures/`: `input.json` is resolved into a request body and
   deep-compared against `expected-request.json`; `upstream-poll.json` goes through normalization and
   is deep-compared against `expected-result.json`.

Step 2 runs **the same normalization function production uses**, not a reimplementation in the tests,
so passing fixtures means passing in production. It also means you can write and validate an entire
plugin without holding an API key.

This repository's CI runs that check on every push. (Until the host's plugin runtime lands on its
default branch, CI emits a warning and skips — a red X only ever means the plugin pack itself is wrong.)

## Documentation

The full protocol docs live in the host repository under
[`docs/plugins/`](https://github.com/tianjiangqiji/nova-image-studio/tree/main/docs/plugins)
(written in Chinese):

| Document | Contents |
| --- | --- |
| [quickstart.md](https://github.com/tianjiangqiji/nova-image-studio/blob/main/docs/plugins/quickstart.md) | First plugin from scratch in 30 minutes |
| [manifest.md](https://github.com/tianjiangqiji/nova-image-studio/blob/main/docs/plugins/manifest.md) | Every `manifest.json` field |
| [ui-schema.md](https://github.com/tianjiangqiji/nova-image-studio/blob/main/docs/plugins/ui-schema.md) | Form description, facet matrix, visibility vocabulary |
| [provider.md](https://github.com/tianjiangqiji/nova-image-studio/blob/main/docs/plugins/provider.md) | Request template DSL, status and result extraction |
| [lifecycle.md](https://github.com/tianjiangqiji/nova-image-studio/blob/main/docs/plugins/lifecycle.md) | Task lifecycle, polling and timeout semantics |
| [errors.md](https://github.com/tianjiangqiji/nova-image-studio/blob/main/docs/plugins/errors.md) | Error codes and troubleshooting |
| [testing.md](https://github.com/tianjiangqiji/nova-image-studio/blob/main/docs/plugins/testing.md) | How to write fixtures |
| [cookbook.md](https://github.com/tianjiangqiji/nova-image-studio/blob/main/docs/plugins/cookbook.md) | "The upstream looks like this, so the schema looks like that" |
| [LLM.md](https://github.com/tianjiangqiji/nova-image-studio/blob/main/docs/plugins/LLM.md) | **Single-file protocol summary to feed an AI** |

If you want an AI to write the plugin: hand it `LLM.md` together with the upstream's API docs and it can
produce all three JSON files directly. Validate the result with the verifier above.

## Submitting a plugin

PRs welcome. Before merging we look at:

- `NOVA_PLUGINS_DIR=... node .../verify.js <your-plugin>` passes
- Packs with `"video"` capability provide at least 3 fixtures: one normal completion, one upstream failure, and one with reference media (single-file text/image providers do not need fixtures)
- `permissions.hosts` lists only the upstream API's domains — no wildcards, no artifact CDNs
- No API keys, accounts or internal addresses anywhere in the pack
- `price` either states the real declared price or is omitted entirely (omitted means no price is shown, never ¥0.00)

## Security notes

- Single-file provider packs and declarative packs are **pure JSON data**; JS drivers execute strictly as isolated server-side functions — the frontend never runs plugin code.
- A plugin may only reach hosts declared in `permissions.hosts`; private ranges and loopback addresses are always refused (SSRF defence).
- Built-in providers with `credential.defaultBaseUrl` lock Base URL editing by default (`credential.baseUrlEditable: false`) so credentials are not redirected to unintended hosts.
- API keys live in the user's browser — the server holds nobody's key, and a plugin pack certainly shouldn't contain one.
- Always inspect `manifest.json` (and optional `index.js`) before installing third-party packs.

## License

AGPL-3.0, matching the host project. See [LICENSE](LICENSE).


