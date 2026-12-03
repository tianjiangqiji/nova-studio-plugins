# Built-in / Sponsor Provider Template (Single `manifest.json`)

[简体中文](README.zh-CN.md) · **English**

For third-party or sponsor API providers that supply **text and/or image models only**. The entire package consists of a single `manifest.json` — **no `index.js`, `ui.schema.json`, `provider.json`, or `fixtures/` required**.

> If your provider **also** offers plugin-based video generation (e.g., Seedance / Sora / MiniMax H3), add `"video"` to `capabilities` and provide `models[]` alongside `index.js` (or `ui.schema.json` + `provider.json`).

## Capability Routing

| Declared `capabilities` | Where Users Configure It |
| --- | --- |
| `"text"` / `"image"` only | Appears in **Settings → Models** under **Built-in Providers** (`内置供应商`). Does **not** show a Key box in **Settings → Plugins**. Users fill their API Key once and sync models via `/v1/models` or `provider.presetModels`. |
| Includes `"video"` (e.g. `["text", "image", "video"]`) | **Models tab**: adds text & image presets using your built-in provider config.<br>**Plugins tab**: displays the dedicated Video API Key input (and conditionally Base URL). |

## Customizing UI & Permissions in `manifest.json`

### 1. Top "Built-in Providers" Selection Card

| Field | UI Element | Notes |
| --- | --- | --- |
| `name` | Card title (top-left) | Provider display name |
| `sponsor.badge` | Pill badge (top-right) | e.g. `"Official"`, `"Sponsor"` |
| `description` | Card summary (2 lines max) | Concise value proposition |
| `capabilities` | Capability pills (bottom-left) | Mapped to Text / Image / Video badges |

### 2. Bottom Sponsor Intro Banner (shown after selecting the provider)

Rendered automatically whenever `manifest.sponsor` is defined:

| Field | UI Element | Notes |
| --- | --- | --- |
| `name` + `sponsor.badge` | Banner header & pill | Same as the selection card |
| `capabilities` (contains `"video"`) | Hint pill beside badge | Automatically notes that video keys are configured under Plugins |
| `sponsor.links` | Top-right external links | Array of `{ label, url }` |
| `sponsor.summary` | Main intro paragraph | Multi-line summary of supported models & protocols |
| `sponsor.highlights` | Bullet list | `string[]`, rendered one item per line |
| `sponsor.perks` | Highlighted bottom bar | Plain string or `{ title, description, code, url }` |

### 3. Base URL Edit Permission (`credential.baseUrlEditable`)

- **Locked by default**: Whenever `credential.defaultBaseUrl` is set, `baseUrlEditable` defaults to **`false`**. Users cannot edit the Base URL in either Model Settings or Plugin Settings, and both backend save/task endpoints enforce the locked URL.
- **Opt-in override**: Set `"baseUrlEditable": true` inside `manifest.credential` only if users are meant to supply mirror or regional URLs (all permitted domains must be listed in `permissions.hosts`).
- **Global lock**: Setting `NOVA_LOCK_PROVIDERS=true` in `backend/.env` enforces read-only URLs across all providers and blocks custom external URLs globally.

### 4. Model Presets & `/v1/models` Classification (`provider`)

- `provider.defaultKind`: Default protocol kind (`openai-compatible`, `google-gemini`, or `anthropic`).
- `provider.listProtocol`: Protocol used when fetching `/v1/models` (`openai`, `google`, or `anthropic`).
- `provider.presetModels`: One-click preset text/image models populated when the user selects your provider.
- `provider.modelRules`: Regex rules (`match`) applied during `/v1/models` discovery to assign `uses`, protocol, `maxRefImages`, `maxOutputSize`, or `ignore: true`.

## Verify Locally

```bash
cp -r _template-provider my-provider
# Update id in my-provider/manifest.json to "my-provider", then run:
NOVA_PLUGINS_DIR=/path/to/plugins \
  node /path/to/nova-image-studio/backend/plugin-runtime/verify.js my-provider
```
