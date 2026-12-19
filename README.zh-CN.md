# Nova Studio Plugins

[English](README.md) · **简体中文**

[Nova Studio](https://github.com/tianjiangqiji/nova-image-studio) 官方插件合集与开发者规范。

Nova Studio 插件体系支持**纯模型供应商（文本 / 图像）**、**插件化视频工作台**以及**多能力合一插件包**（同时覆盖文本、图像与视频），提供三种打包形态：

### 1. 纯供应商 / 赞助商单文件模式（仅 `text` / `image`）
只需 **1 个 `manifest.json`**（无须 `index.js`、`ui.schema.json` 或 `provider.json`）。安装后会自动出现在「设置 → 模型配置」顶部的**「内置供应商」**卡片中，用户选中后只需填写 API Key 即可使用（不在「设置 → 插件」显示视频密钥框）。
```
my-provider/
└── manifest.json      # 供应商元信息、默认 URL、权限白名单、赞助商卡片、预设模型与分类规则
```

### 2. 极简 JS 驱动模式（视频 / 多能力推荐）
只需**一个描述文件 + 一个 JS 纯函数驱动**，无需手写繁琐的 `ui.schema.json` 与 `provider.json`。UI 由宿主智能合成器自动推导，前端零侵入；若在 `capabilities` 中同时声明 `["text", "image", "video"]`，即可一个插件包打通对话、出图与视频生成。
```
my-plugin/
├── manifest.json      # 插件元信息、能力声明、支持模型、时长/比例、权限白名单
├── index.js           # 纯函数驱动：组装请求、轮询、解析产物（视频能力需要）
└── fixtures/          # 离线自检用例（推荐提供）
```

### 3. 经典三 JSON 声明式模式（兼容）
```
my-plugin/
├── manifest.json      # 插件信息
├── ui.schema.json     # 手写表单渲染结构
├── provider.json      # 基于字符串模板的请求与提取规则
└── fixtures/          # 离线用例
```

## 仓库里有什么

| 目录 | 形态 | 说明 |
| --- | --- | --- |
| [`88api/`](88api/) | 极简双文件 | **赞助商包**（文本 + 图像 + 视频）：88API Token聚合平台，香港企业运营，提供高质量 DeepSeek 算力及主流多模型接入。[专属注册赠送额度](https://88api.net/register?aff=90gU) · [API 请求地址](https://api.88api.net)。 |
| [`infistar/`](infistar/) | 单文件供应商 | **赞助商包**（文本 + 图像）：Infistar（无限星河）网关，聚合 200+ 主流模型，预设 GPT-6.2 / Claude 5.5 / Gemini 4 / Grok / DeepSeek / Qwen / GLM，以及 GPT Image 2.6 / Nano Banana 2.1 / Grok Imagine / Seedream 生图模型。 |
| [`orcarouter/`](orcarouter/) | 单文件供应商 | **官方内置赞助商包**（文本 + 图像），随 Nova Studio Docker 镜像分发。[推荐注册 / 获取 Key](https://www.orcarouter.ai/ref/ref_e5d3f1237deee083dd71)。 |
| [`_template-provider/`](_template-provider/) | 单文件供应商 | **内置/赞助商文本+图像模板**。仅含一个 `manifest.json`，含预设模型与 `modelRules` 示例。 |
| [`_template-video/`](_template-video/) | 极简双文件 | **官方推荐视频模板**。基于 JS 纯函数驱动，自动推导 UI，复制它开始开发。 |
| [`sora/`](sora/) | 极简双文件 | **OpenAI Sora 实战插件**。标准 JS 驱动，包含完整 fixtures。 |
| [`ccode/`](ccode/) | JS 驱动与独立 UI 配置 | **Ccode 2.2.0**，提供文本、图像和 14 个视频模型，含镜头编排、历史任务续写、样片转正示例。 |
| [`_example-video/`](_example-video/) | 三 JSON 声明式 | 经典声明式模板（兼容原有规范）。 |

> 以 `_` 开头的目录在宿主扫描时会自动跳过，因此可以将整个仓库直接克隆到 `backend/plugins/` 下。

## 安装

插件的安装就是**把目录放进宿主的 `backend/plugins/` 文件夹**，由管理员在服务器上操作。宿主界面只能查看已装插件、填写各自的调用凭据，装不了也删不了插件。

整个合集：

```bash
cd /path/to/nova-image-studio/backend/plugins
git clone https://github.com/tianjiangqiji/nova-studio-plugins.git .
```

只要其中一个插件（例如 `sora`）：

```bash
cd /path/to/nova-image-studio/backend/plugins
git clone --filter=blob:none --sparse https://github.com/tianjiangqiji/nova-studio-plugins.git tmp
cd tmp && git sparse-checkout set sora && mv sora .. && cd .. && rm -rf tmp
```

或者最朴素的方式——下载 zip，把 `sora/` 目录拖进 `backend/plugins/`。

**Docker 部署**：compose 会把宿主机 `./plugins` 挂载覆盖镜像内置插件目录，所以直接把整个合集 clone 成那个文件夹即可——宿主会静默跳过文件和 `.`、`_` 开头的目录（`.git`、`_template-*`），无需任何清理：

```bash
mkdir -p data
git clone --depth 1 https://github.com/tianjiangqiji/nova-studio-plugins.git plugins
# 后续更新：cd plugins && git pull && docker compose restart
```

装完**不用重启后端**：设置 → 插件里点一下「刷新」，宿主会重扫目录。

## 极简开发指南（推荐）

- 若接入**纯文本 / 图像 API 供应商或赞助商**：复制 `_template-provider` 为 `my-provider` 并修改 `manifest.json` 即可（见 [`_template-provider/README.zh-CN.md`](_template-provider/README.zh-CN.md)）。
- 若接入**视频生成或三合一供应商**：复制 `_template-video` 为 `my-plugin`，参阅 [`_template-video/README.zh-CN.md`](_template-video/README.zh-CN.md)。

```bash
cp -r _template-provider my-provider   # 仅文本/图像模型供应商
# 或
cp -r _template-video my-plugin        # 视频或文本/图像/视频三合一插件
```

### 内置供应商与赞助商卡片 `manifest.json` 定制指南

当插件在 `manifest.json` 中声明 `capabilities`（如 `["text", "image"]` 或 `["text", "image", "video"]`，或 `kind: "provider"`）且包含 `credential.defaultBaseUrl` 时，宿主会在「设置 → 模型配置」自动展示以下两个可定制界面区域：

1. **能力与密钥入口隔离**：
   - **仅 `text` / `image`**：只在「设置 → 模型配置」提供一键接入与密钥配置，**不会**在「设置 → 插件」生成多余输入框；文本与图片模型密钥在模型配置里填写，也支持通过 `/v1/models` 自动识别与分类。
   - **同时含 `video`**（如 `["text", "image", "video"]`）：在「模型配置」接入文本/图像能力，**视频生成所需 API Key 则在「设置 → 插件」单独填写**，界面会自动给出提示。

2. **区域一：「内置供应商」选择卡片（顶部列表）**：
   - `manifest.name` → 卡片左上角标题（供应商名称）
   - `manifest.sponsor.badge` → 卡片右上角身份徽章（如 `"官方自营"`、`"赞助商"`）
   - `manifest.description` → 卡片中部简介文案（最多显示 2 行）
   - `manifest.capabilities` → 卡片左下角能力标签（按序渲染为 `文本`、`图片`、`视频`）

3. **区域二：选中后的供应商介绍横幅（编辑器顶部）**（由 `manifest.sponsor` 控制）：
   - `manifest.name` + `manifest.sponsor.badge` → 横幅左上角标题与徽章；若 `capabilities` 含 `"video"`，徽章旁会自动出现「视频密钥请在『设置 → 插件』单独填写」提示胶囊
   - `manifest.sponsor.links` → 横幅右上角快捷外链（`[{ "label": "控制台", "url": "https://..." }]`）
   - `manifest.sponsor.summary` → 横幅正文详细介绍
   - `manifest.sponsor.highlights` → 亮点项目符号列表（`string[]`）
   - `manifest.sponsor.perks` → 底部高亮专属福利栏，支持纯字符串或对象 `{ "title", "description", "code", "url" }`（带优惠码胶囊与「打开入口」按钮）

4. **Base URL 修改权限（默认锁定）**：
   - 只要 `manifest.json` 声明了 `credential.defaultBaseUrl`，`credential.baseUrlEditable` **默认值为 `false`**：Base URL 在「模型配置」与「插件设置」均不可编辑，且后端会拒绝被篡改的 `baseUrl`。
   - 如确需允许用户切换备用/反代域名，必须在 `manifest.json` 显式配置 `"credential": { ..., "baseUrlEditable": true }`，并把所有允许域名写入 `permissions.hosts`。
   - 宿主若在 `backend/.env` 设置 `NOVA_LOCK_PROVIDERS=true`，则会全局强制锁定全部供应商 URL 并屏蔽新增自定义站。

5. **预设模型与 `/models` 自动识别（`manifest.provider`）**：
   - `provider.defaultKind`（`openai-compatible` / `google-gemini` / `anthropic`）与 `provider.listProtocol`（`openai` / `google` / `anthropic`）
   - `provider.presetModels`：选中内置供应商时预填的默认文本/图像模型及协议、最大参考图数等参数
   - `provider.modelRules`：点击「从 `/v1/models` 获取模型」时按正则 `match` 自动分配 `uses`（`text` / `image` / `video`）、协议、参数或 `ignore: true`。

### 前端 UI 兼容与新模式扩展原理
1. **为什么不需要写 React 组件？**
   视频生成的核心交互高度收敛（提示词、模型、比例、时长、垫图）。插件严禁向宿主注入 DOM/React 组件（防止 XSS 攻击、样式冲突及环境割裂）。
2. **新模式（如运镜、首尾帧、参数调节）如何支持？**
   通过“数据驱动”机制，在 `manifest.json` 的 `features.customControls` 中声明控件即可。后端智能合成器会将控件映射为合规的 UI 协议并下发给宿主渲染，用户选择的值直接通过 `ctx.fields.<key>` 传入你的 `index.js`！


然后照 [`_example-video/README.zh-CN.md`](_example-video/README.zh-CN.md) 改四个地方。第一件事是把
`manifest.json` 的 `id` 改成 `my-plugin`——**`id` 必须与目录名一致**。核心思路一句话：
**不写规则，写事实。**

上游往往有一堆模型 ID，它们其实是几个维度的组合（档位 × 分辨率）。你把每个真实存在的
组合列成一行 `variant`：

```json
"variants": [
  { "model": "h3-standard-768p",  "tier": "standard", "resolution": "768P" },
  { "model": "h3-standard-1080p", "tier": "standard", "resolution": "1080P" },
  { "model": "h3-lite-768p",      "tier": "lite",     "resolution": "768P" }
]
```

宿主就能自己算出：该提交哪个模型 ID、选了 Lite 之后分辨率里还剩哪些选项、切换档位后
把不存在的取值收敛到哪里。上例中 Lite 没有 1080P，于是选中 Lite 后分辨率只剩一个
选项并自动隐藏——这些都不需要你写任何条件。

## 可选视频高级功能

这些扩展沿用 `apiVersion: 1`。安装 Ccode 2.2.0 前请先升级 OSS 前后端，旧宿主会拒绝无法识别的字段类型。已有插件可以继续使用原来的字段。

双文件插件在 `manifest.json` 的 `features.customControls` 中添加控件。使用独立 `ui.schema.json` 时，把控件写入 `fields`。`advanced: true` 将普通选择器、开关或文本放到高级设置中。第一个非高级 `textarea` 绑定主提示词。宿主按条件显示并校验控件，驱动从 `ctx.fields` 读取可见值。

```json
[
  { "key": "seed", "label": "随机种子", "type": "integer", "min": 0, "max": 2147483647 },
  { "key": "sound", "label": "生成音轨", "type": "switch", "advanced": true, "default": true },
  { "key": "soundPrompt", "label": "音效", "type": "textarea", "advanced": true, "showIf": { "sound": [true] } },
  { "key": "layout", "label": "镜头编排", "type": "select", "advanced": true, "default": "single",
    "options": [{ "value": "single", "label": "单段" }, { "value": "cuts", "label": "多场景" }, { "value": "timeline", "label": "关键帧" }] },
  { "key": "shots", "label": "场景", "type": "scenes", "min": 4, "max": 30, "maxCount": 10, "required": true, "showIf": { "layout": ["cuts"] } },
  { "key": "frames", "label": "关键帧", "type": "keyframes", "durationField": "seconds", "required": true, "showIf": { "layout": ["timeline"] } }
]
```

- `integer` 接收范围内的整数，留空时省略，`0` 会保留。`scenes` 和 `keyframes` 均传递有序的 `{ prompt, time }[]`。场景的 `time` 是每段整数秒数，关键帧的 `time` 从零起严格递增且小于 `durationField` 指向的总秒数。驱动负责映射为上游的 `duration` 或 `timestamp`。
- `showIf` 匹配时显示，`hideIf` 匹配时隐藏。条件内各键取交集，同一键的候选值取并集。`rules` 按顺序叠加所有匹配的 `when`，可覆盖 `required`、`maxLength`、素材 `maxCount`、`extensions`、`maxBytes` 和 `durationLimit`。如 `{"when":{"tier":["short"]},"durationLimit":{"minSeconds":3,"maxSeconds":30}}` 只限制每段，增加 `maxTotalSeconds` 可限制该槽合计。主提示词可用 `"$media.lastFrame": [0]` 判断尾帧槽是否为空。
- 历史续写使用 `type: "task-id"`。驱动在成功产物 `assets[]` 返回上游 `taskId`，宿主列出同插件、同模型的已完成记录，也允许手填 ID。使用 `lastFrameUrl` 提供 HTTP 或 HTTPS 尾帧链接。
- 样片转正由独立 schema 的 `upgrade` 或双文件插件的 `features.upgrade` 启用。`when` 选择来源，`target` 覆盖目标档位，`idField` 指向目标下可见的 `text` 字段。`carryFields` 指定保留的原参数，其余使用默认值。驱动在产物中返回 `draftTaskId` 和可选的 `upgradeExpiresAt`（ISO 日期、秒或毫秒时间戳），缺省按完成时间加 `validHours` 计算。宿主在用户确认后创建一条新任务，并拦截本地历史中正在处理或已成功的重复转正。上游负责最终的有效期和次数限制。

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

JS 驱动在 `buildSubmit` 中读取 `ctx.fields.draftTaskId`，转正时按上游要求省略原素材和普通生成参数。声明式插件可以在 `provider.json` 的 `poll.result.assets[]` 中为上述结果字段配置取值路径。完整示例见 [Ccode 字段配置](ccode/ui.schema.json) 和 [请求及结果映射](ccode/index.js)。

## 验证：不花额度就能确认插件是对的

在宿主仓库里跑校验器，用 `NOVA_PLUGINS_DIR` 指向这个仓库：

```bash
git clone https://github.com/tianjiangqiji/nova-image-studio.git
NOVA_PLUGINS_DIR=/path/to/nova-studio-plugins \
  node nova-image-studio/backend/plugin-runtime/verify.js
```

它做两件事：

1. **结构校验** — 字段缺失、类型不对、`variants` 少写了某个 facet、模型 ID 没在
   `manifest.models` 里申报过，都会指出具体路径和行号。
2. **契约用例** — 跑 `fixtures/` 里的每个用例：`input.json` 求出请求体，与
   `expected-request.json` 深比较；`upstream-poll.json` 过一遍归一化，与
   `expected-result.json` 深比较。

第 2 步用的是**线上同一个归一化函数**，不是测试里另写一份，所以 fixtures 通过就等于
线上行为通过。这也意味着你可以在完全没有 API Key 的情况下把插件写完、验对。

本仓库的 CI 对每次推送都跑这套校验。（宿主的插件运行时尚未发布到默认分支之前，
CI 会打一条 warning 并跳过——红叉只代表插件包本身写错了。）

## 文档

完整协议文档在宿主仓库
[`docs/plugins/`](https://github.com/tianjiangqiji/nova-image-studio/tree/main/docs/plugins)：

| 文档 | 内容 |
| --- | --- |
| [quickstart.md](https://github.com/tianjiangqiji/nova-image-studio/blob/main/docs/plugins/quickstart.md) | 30 分钟从零写出第一个插件 |
| [manifest.md](https://github.com/tianjiangqiji/nova-image-studio/blob/main/docs/plugins/manifest.md) | `manifest.json` 每个字段 |
| [ui-schema.md](https://github.com/tianjiangqiji/nova-image-studio/blob/main/docs/plugins/ui-schema.md) | 表单描述、facet 矩阵、可见性词汇 |
| [provider.md](https://github.com/tianjiangqiji/nova-image-studio/blob/main/docs/plugins/provider.md) | 请求模板 DSL、状态与产物提取 |
| [lifecycle.md](https://github.com/tianjiangqiji/nova-image-studio/blob/main/docs/plugins/lifecycle.md) | 任务生命周期、轮询与超时语义 |
| [errors.md](https://github.com/tianjiangqiji/nova-image-studio/blob/main/docs/plugins/errors.md) | 错误码与排查 |
| [testing.md](https://github.com/tianjiangqiji/nova-image-studio/blob/main/docs/plugins/testing.md) | fixtures 怎么写 |
| [cookbook.md](https://github.com/tianjiangqiji/nova-image-studio/blob/main/docs/plugins/cookbook.md) | 「上游长这样，schema 该怎么写」对照例子 |
| [LLM.md](https://github.com/tianjiangqiji/nova-image-studio/blob/main/docs/plugins/LLM.md) | **喂给 AI 的单文件协议摘要** |

如果你想让 AI 帮你写插件：把 `LLM.md` 和上游的 API 文档一起给它，它能直接产出三个
JSON 文件。写完用上面的校验器验一遍即可。

## 提交插件

欢迎 PR。合并前会看这几点：

- `NOVA_PLUGINS_DIR=... node .../verify.js <your-plugin>` 通过
- 包含 `"video"` 能力的插件至少提供 3 个 fixtures：一个正常完成、一个上游失败、一个带参考素材；纯 `text` / `image` 供应商单文件包无须 fixtures
- `permissions.hosts` 只列上游 API 的域名，不要图省事列通配或产物 CDN；若开放 `credential.baseUrlEditable: true`，需在其中列全允许域名
- 不含任何 API Key、账号、内网地址
- `price` 要么写真实申报价，要么整个字段删掉（不写就不显示价格，不会显示 ¥0.00）

## 安全说明

- 纯供应商与声明式插件包均为**纯 JSON 数据**；JS 驱动仅在服务端隔离的插件运行时中按纯函数契约执行，前端完全不运行插件代码。
- 插件与代理请求只能访问 `permissions.hosts` 里申报过的主机；私有网段与回环地址一律拒绝（SSRF 防线）。
- 声明了 `credential.defaultBaseUrl` 的内置供应商默认禁止修改 Base URL（`credential.baseUrlEditable` 默认 `false`），防止凭据被诱导发往未知域名。
- API Key 存在用户浏览器本地，服务器不持有任何人的密钥；插件包里当然也不该有。
- 安装第三方插件前建议先审阅 `manifest.json`（及可选的 `index.js`）。

## 许可

AGPL-3.0，与宿主项目一致。见 [LICENSE](LICENSE)。
