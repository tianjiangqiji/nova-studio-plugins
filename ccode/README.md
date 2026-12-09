# Ccode API（官方内置全能力插件包）

官方自营高性价比中转站，一个平台覆盖：

- **文本模型**：`gpt-6.2-astra-c` / `gpt-6.2-sol-c`（Responses 协议）、`gemini-3.8-flash-i`（Google Gemini 协议）、`deepseek-v4.1-flash`（Chat Completions），以及 `claude-*`（Anthropic Messages）
- **图像模型**：GPT-Image 2 / 2.5 / 2.6、Gemini 2.5 / 3 / 3.1 / Nano Banana 2.1 & 3（Google 协议，Banana 3 支持 8K / 多图层 / SVG / 无损超分）、Grok Imagine 1.0 / 2.0（最高 5 张参考图）
- **视频模型**（7 个模型，分辨率单独选择）
  - **Seedance 2.0 / Fast / Mini**：480P–4K，4–15 秒，9 图 / 3 视频 / 3 音频。
  - **Seedance 2.5**：480P–4K，4–30 秒，30 图 / 10 视频 / 10 音频。
  - **Seedance 2.5 Flash**：480P–720P，4–30 秒，10 图 / 5 视频 / 5 音频。
  - **Wan 3**：480P–1080P，4–30 秒，10 图 / 5 视频 / 5 音频。
  - **Wan 4 (HappyWan)**：480P–1080P，2–45 秒，50 图 / 10 视频 / 10 音频，支持全能参考与首尾帧。参考视频与音频单段 2–30 秒，各自合计不超过 30 秒。

视频价格由 Ccode 实际计费决定，插件不内置价格。

## 配置说明

1. **文本与图像模型**：打开「设置 → 模型配置」，点击选择 **Ccode API**，只需填写 API Key 即可使用内置预设模型或点击「获取模型」。
2. **视频工作台**：打开「设置 → 插件」中的 **Ccode API** 视频卡片，填写视频 API Key（默认地址 `https://api.ccode.vip`）。

## 多语言支持（i18n 示范包）

本插件自带 [`locales/en.json`](locales/en.json)，作为官方自营插件的多语言翻译示范，覆盖：

- 供应商卡片简介、`sponsor` 权益横幅与外链标题、`credential.label`
- 全部 7 个视频模型的 `name` / `shortName` / `description`
- `ui.schema.json` 中的 `modelSelector` 档位/分辨率文案、字段标签、模式选项、提示语及提示词预设（`presets`）

前端切换至英文界面时自动读取 `locales/en.json`，缺失字段回退至 `manifest.json` 与 `ui.schema.json`。在 `backend/` 目录执行 `npm run plugins:verify ccode` 会一并校验语言包结构。
