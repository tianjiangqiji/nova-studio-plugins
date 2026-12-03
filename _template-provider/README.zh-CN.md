# 内置供应商 / 赞助商模板（纯 `manifest.json`）

**简体中文** · [English](README.md)

适用于**仅提供文本 / 图像模型服务**的第三方或赞助商供应商：整个插件包只需要一个 `manifest.json`，**无需 `index.js`、`ui.schema.json`、`provider.json` 或 `fixtures/`**。

> 如果该供应商**同时**提供插件化视频工作台（例如 Seedance / Sora / MiniMax H3），只需在 `capabilities` 中追加 `"video"`，并补齐 `models[]` 与 `index.js`（或 `ui.schema.json` + `provider.json`）即可成为二合一 / 三合一供应商包。

## 能力隔离规则

| `capabilities` 声明 | 前端入口与配置位置 |
| --- | --- |
| 仅 `"text"` / `"image"` | 只出现在「设置 → 模型配置」的**「内置供应商」**卡片中；**不在「设置 → 插件」显示密钥输入框**。用户选中后仅需填写 API Key，并可通过 `/v1/models` 同步或自动写入 `provider.presetModels`。 |
| 包含 `"video"`（含 `["text", "image", "video"]`） | **模型配置页**：作为内置供应商接入文本 / 图像模型；<br>**设置 → 插件页**：单独填写视频生成所需的 API Key（及有条件开放的 Base URL）。 |

## `manifest.json` 可定制字段说明

### 1. 「内置供应商」选择卡片（顶部列表区）

| 字段 | 界面位置 | 说明 |
| --- | --- | --- |
| `name` | 卡片左上角标题 | 供应商展示名称，建议简短直观 |
| `sponsor.badge` | 卡片右上角徽章 | 身份标签，如 `"官方自营"`、`"赞助商"`、`"开源推荐"` |
| `description` | 卡片中部简介 | 最多展示 2 行摘要 |
| `capabilities` | 卡片左下角能力胶囊 | 按顺序映射为 `文本`、`图片`、`视频`；省略时按 `kind` 推断 |

### 2. 选中后的供应商介绍横幅（编辑器顶部横幅区）

当 `manifest.sponsor` 存在时，在选中供应商后自动渲染，所有文案与跳转均来自 `manifest.json`：

| 字段 | 界面位置 | 说明 |
| --- | --- | --- |
| `name` + `sponsor.badge` | 横幅左上角标题与徽章 | 与顶部卡片保持一致 |
| `capabilities`（含 `"video"`） | 徽章右侧提示胶囊 | 自动展示「视频密钥请在『设置 → 插件』单独填写」 |
| `sponsor.links` | 横幅右上角外链列表 | `[{ "label": "控制台", "url": "https://..." }]` |
| `sponsor.summary` | 横幅正文段落 | 详细说明支持协议、模型范围与服务特点 |
| `sponsor.highlights` | 特性项目符号列表 | `string[]`，每条一行 |
| `sponsor.perks` | 横幅底部高亮福利条 | 可传纯字符串，或对象 `{ title, description, code, url }`（`code` 显示为优惠码胶囊，`url` 显示「打开入口」） |

### 3. Base URL 修改权限控制（默认锁定）

- **默认行为**：只要 `manifest.json` 配置了 `credential.defaultBaseUrl`，默认 **`baseUrlEditable = false`**——即**用户无法修改该内置供应商的 Base URL**（无论在「模型配置」还是「插件设置」中均为只读，且后端提交视频任务与保存配置时会校验防篡改）。
- **显式放行**：仅当供应商确实需要让用户切换到自建镜像或备用网关时，才在 `manifest.json` 设置 `"credential": { ..., "baseUrlEditable": true }`，并在 `permissions.hosts` 中列全允许的域名。
- **全局锁覆盖**：管理员若在宿主 `backend/.env` 设置 `NOVA_LOCK_PROVIDERS=true`，则会强制锁定全部内置供应商 URL 并禁止新增外部自定义站。

### 4. 模型预设与自动识别（`provider`）

- `provider.defaultKind`：默认供应协议（`openai-compatible` / `google-gemini` / `anthropic`）。
- `provider.listProtocol`：请求 `/v1/models` 拉取模型列表的协议（`openai` / `google` / `anthropic`）。
- `provider.presetModels`：选中供应商后一键预填的常用文本/图像模型列表（`uses`、`textProtocol`、`imageProtocol`、`maxRefImages`、`maxOutputSize`、`supportsAdvancedParams`）。
- `provider.modelRules`：用户在界面点击「从 `/v1/models` 获取模型」时，按正则 `match` 自动判断每个模型属于 `text`、`image` 还是 `video`（`uses`），或直接 `ignore: true` 跳过，并自动填入协议、最大参考图数量与最高输出分辨率。

## 本地验证

```bash
# 将 _template-provider 复制为不带下划线的插件目录，并修改 id 与目录名一致
cp -r _template-provider my-provider
# 编辑 my-provider/manifest.json 后运行校验器
NOVA_PLUGINS_DIR=/path/to/plugins \
  node /path/to/nova-image-studio/backend/plugin-runtime/verify.js my-provider
```
