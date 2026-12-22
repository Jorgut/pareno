<p align="center">
  <img src="brand/pareno-app-icon.svg" alt="PARENO official app icon" width="112" height="112">
</p>

# PARENO · 并言

<p align="center"><sub>PARENO 品牌标识及应用图标 © 2026 ArchIntera</sub></p>

[English](README.md) | 简体中文

![PARENO 主视觉：写作、阅读与对话](website/public/lab/assets/hero.svg)

![PARENO V0.10 主视觉：写作、阅读与对话](assets/v0.10/hero.svg)

**自适应语言交互系统（Adaptive Language Interaction System）**

写得更准确，读得更自然，在真实工作和对话中学习语言。

[官网](https://pareno.altn.vision) · [Desktop](https://pareno.altn.vision/desktop/) · [Obsidian 安装](https://pareno.altn.vision/install/) · [正式发行](https://github.com/Jorgut/pareno/releases) · [反馈](https://github.com/Jorgut/pareno/issues)

PARENO 是 ArchIntera 的语言交互产品。已发布的 macOS 桌面写作检查器和 Obsidian 插件将审校、翻译及解释带入用户正在使用的应用。V0.10 开发方向进一步加入自适应阅读、AI 对话辅助、离线词典及语言画像。三个工作流共享语言能力，不要求用户切换到独立学习课程。

**核心原则：调整语言难度，而非降低知识深度。** 保持正文连续、保留专业术语和证据，用户始终决定是否采纳修改及保存学习反馈。

> 版本说明：本页为仓库首页，包含 V0.10 语言层和明确标注的 V0.11 产品展示。当前正式发行仍为 Obsidian 0.9.0、Desktop 0.9.23。阅读、对话和词典的开发功能已进入仓库，但不代表已随正式版发行。[开发 PR #12](https://github.com/Jorgut/pareno/pull/12)。

## PARENO 交互演示

以下为 V0.10 独立 HTML 设计原型的真实浏览器交互录制，不是正式客户端录像。纠错与语言画像为示例数据，不连接实时模型，也不是正式评级。GIF 不含声音。[交互 HTML 源文件（下载仓库后本地打开）](examples/interactive-showcase/index.html) · [设计说明与复现方式](docs/design/interaction-demos.md)。

### 01 · 智能纠错

![智能纠错](assets/demos/intelligent-correction.gif)

### 02 · 自适应词汇辅助

![自适应词汇辅助](assets/demos/adaptive-vocabulary.gif)

### 03 · CEFR 分级回答

![CEFR 分级回答](assets/demos/cefr-reading.gif)

### 04 · Word Wise 与词典

![Word Wise 与词典](assets/demos/word-wise-dictionary.gif)

### 05 · 注释密度

![注释密度](assets/demos/assistance-density.gif)

### 06 · 个性化语言画像

![个性化语言画像](assets/demos/language-profile.gif)

## 产品界面与入口

<p align="center">
  <a href="https://pareno.altn.vision/desktop/"><img src="assets/pareno-desktop-0.9.23.webp" width="58%" alt="Pareno Desktop 0.9.23 review HUD"></a>
  <a href="https://pareno.altn.vision/install/"><img src="assets/pareno-obsidian-panel.webp" width="31%" alt="PARENO Obsidian writing review sidebar"></a>
</p>

*已有官网及仓库产品界面预览：Desktop 0.9.23 与 Obsidian 侧栏。不是本轮重新采集的真机截图。*

| 平台 | 入口与用途 | 当前发布状态 |
| --- | --- | --- |
| Pareno Desktop | 光标旁 HUD、菜单栏、⌥⌘G；邮件、网页输入、文档、聊天 | [macOS 13+ · 0.9.23 DMG](https://github.com/Jorgut/pareno/releases/download/desktop-0.9.23/ParenoDesktop-0.9.23.dmg) |
| PARENO for Obsidian | 正文批注、侧栏、命令面板；笔记、长文、双语写作 | [0.9.0 安装](https://pareno.altn.vision/install/)，Obsidian 1.5.0+，含移动端 |
| Agent Skills | 写作、阅读、对话按任务调用 | Writing 已有；Reading / Conversation 为 V0.10 开发版 |
| Standalone Reading Demo | 浏览器内本地阅读、词典与评级实验 | 开发原型，未作为正式应用发行 |

### Writing · 写作

原文、问题说明和可编辑修改稿并列展示。支持检查润色、忠实与自然译文、解释表达、作者风格及中英核对（具体任务因客户端而异）。保留作者意图及手动确认机制，不静默覆盖原文。

<p align="center">
  <img src="website/public/desktop-translate.webp" width="48%" alt="Desktop translation result">
  <img src="website/public/desktop-explain.webp" width="48%" alt="Desktop explanation result">
</p>

*已有 Desktop 翻译与解释界面预览，来自官网素材。*

### Reading · 阅读（开发中）

![Reading 交互概念](assets/v0.10/reading-concept.svg)

*交互概念图，非原生 Obsidian 截图。独立浏览器原型已有上方注释、自然换行和本地语音入口。*

- A：词汇上方简注与连续正文；目标交互是点击英文单词发音。
- C：点击简注查看详细词义、语境及例句。
- Audio：本地系统语音可用时分别朗读单词、释义和例句。CMUdict 是发音数据，不是音频文件。
- 根据阅读辅助等级、专业知识和明确词义反馈选择注释，不修改文章原文。
- 实际音频、移动端触控、无障碍以及原生 Obsidian 阅读界面仍需验收。

### Conversation · 对话（V0.2 开发提案）

**面向 AI 助手的通用自适应语言层。** 不局限于 ChatGPT。[13 类平台指南、兼容性矩阵、统一协议及测试计划](docs/research/conversation-v0.2/README.md)。默认 Basic 连续正文；Enhanced 与 Native 必须经过实际宿主验证。官方文档及本地协议测试不代表各模型已通过实测。浏览器扩展及可移植语言画像处于研究阶段。

![Conversation 交互概念](assets/v0.10/conversation-concept.svg)

*交互概念图，非 ChatGPT 原生界面截图。*

在正常专业对话中纠正真实语法、拼写和语序错误，选择性解释词汇，保留引用、图表及知识深度。ChatGPT、Work、Codex 等宿主采用能力适配；未验证的宿主使用普通连续正文与简短行内释义，不声称可以修改聊天界面、直接发音或自动跨端同步。用户的本次任务及明确语言要求优先。

### PARENO Reader · V0.11（开发中）

<p align="center">
  <img src="brand/pareno-reader-icon.svg" width="160" height="160" alt="PARENO Reader V1.0 定稿 P. 图标">
</p>

*Reader 系列 V1.0 定稿图标。 [矢量母版与几何规范](docs/design/reader-icon-v1.0.md)。Reader 应用仍处于开发阶段。*

![Reader 四类设备概念图](website/public/lab/assets/reader-devices.svg)

此前 PR #18 的八种格式样本（EPUB 2/3、MOBI、AZW3、FB2、TXT、Markdown、HTML）通过解析、本地书库、章节恢复及完整 OEWN 英英词典验收；最新《白鲸》专项通过。最新持久化回归被取消，精确定位、复杂图文排版、完整英汉词典、PDF、原生设备及实际语音仍待验收。

- [导入引擎研发 PR #18](https://github.com/Jorgut/pareno/pull/18) · [Reader 原型源码](website/public/lab/reader/index.html)
- 本页 Reader Annotation Lab 仅提供 TXT、示例词典、会话状态及四类设备六种浏览器布局；不是完整导入引擎。
- 注释位置、语言、密度、视觉标记、主题及阅读预设可操作。

### PARENO Conversation · V0.2（开发中）

![13 类 AI 平台适配概念](website/public/lab/assets/universal-ai.svg)

面向 AI 助手的通用自适应语言层，不限于 ChatGPT。UALP 0.2 提供纠错、语境词汇辅助、正文保护及宿主能力分级。13 类平台为文档入口研究，既有项目测试与下方十个用户 Prompt 实测会话分别统计。

[平台指南](https://github.com/Jorgut/pareno/tree/073aaca2bf932ea4353759a6bd19b34f00175417/skills/pareno-conversation/references/adapters) · [研发 PR #19](https://github.com/Jorgut/pareno/pull/19) · [Conversation Lab 源码](website/public/lab/conversation/index.html)

![Basic / Enhanced / Native](website/public/lab/assets/interaction-tiers.svg)

Basic 为所有未验证宿主的默认模式；Enhanced 和 Native 需要独立验收。没有第三方原生 UI 或真机发音认证。

#### 完整 AI 聊天界面对比

相同用户问题、纠错及核心回答，三种渲染方式。即使不支持自定义 UI，仍能采用文本语言辅助。以下为独立高保真设计图，不是实际第三方平台截图。

| Level 1 · Basic（纯文本） | Level 2 · Enhanced（条件交互） | Level 3 · Native（自有或授权界面目标） |
| --- | --- | --- |
| [![Basic 完整聊天](website/public/lab/assets/chat-basic.svg)](website/public/lab/assets/chat-basic.svg) | [![Enhanced 完整聊天](website/public/lab/assets/chat-enhanced.svg)](website/public/lab/assets/chat-enhanced.svg) | [![Native 完整聊天](website/public/lab/assets/chat-native.svg)](website/public/lab/assets/chat-native.svg) |

| 功能（设计能力，不代表已验收） | Basic | Enhanced | Native |
| --- | --- | --- | --- |
| 纠错与语言难度适配 | 文本 | 文本 | 文本 |
| 语境词汇注释 | 括号简注 | 行内或交互控件 | Ruby 或等效行内注释 |
| 详细释义 | 文本按需 | 经验证控件 | 经验证控件 |
| 单词、释义、例句发音 | 不承诺 | 独立验证后支持 | 独立验证后支持 |
| 词义学习反馈 | 显式文本 | 条件交互 | 自有 UI 目标 |
| 渲染控制 | 宿主 | 宿主专项验证 | 自有或明确授权 |

[完整交互对照](website/public/lab/conversation/compare.html) · [V0.3 十个平台实测审计](docs/research/conversation-v0.3/README.zh-CN.md) · [无安装 Quick Start](website/public/lab/conversation/quick-start.zh-CN.md) · [V0.3 本地交互原型](website/public/lab/conversation/v03.html)

**V0.4b 引擎验收：** [引擎及许可证](docs/research/multilingual-v0.4/engine-v04b.md) · [真机及宿主验收](docs/research/multilingual-v0.4/device-host-validation.md)。实验识别引擎、FLORES 语料与词典导入，真实产品及用户验收独立记录。

**V0.4 多语言智能（开发中）：** [多语言交互 Lab](website/public/lab/multilingual/index.html) · [快速启动](website/public/lab/multilingual/quick-start.zh-CN.md) · [全局指令](website/public/lab/multilingual/global.zh-CN.txt) · [架构与边界](docs/research/multilingual-v0.4/README.zh-CN.md)。本地保守语言识别、确认语言目标、独立画像、样例词典、双向书写及 Ruby 参考渲染；不代表第三方宿主或正式产品完成接入。

**V0.3c 补充验收：** [配对实验记录审核](website/public/lab/conversation/review.html) · [证据复核](docs/research/conversation-v0.3/evidence-review-v03c.md)。合成数据校验不代表真实宿主对照实验。

**V0.3c 全局适配：** [本地指令合并工具](website/public/lab/conversation/global.html) · [全局指令模板](website/public/lab/conversation/global-instructions.zh-CN.txt) · [16 项验收](docs/research/conversation-v0.3/global-adaptation-v03c.md)。账户实际配置及 Skill 调用仍待验证。

**V0.3b 自有交互原型：** [词典、发音与可移植画像](website/public/lab/conversation/interactive.html) · [宿主对照实验记录工具](website/public/lab/conversation/experiment.html) · [验收及边界](docs/research/conversation-v0.3/integration-v03b.md)。未验收第三方 Skill 安装或真机语音。

**10 个真实 Prompt 会话，Basic 文本辅助已观察，非平台认证。** Grok、Muse、Perplexity、DeepSeek、OpenCode CLI、豆包、Antigravity、Gemini、WorkBuddy、Claude。原始截图私下保存；未核验 Skill 安装、Enhanced/Native、独立发音或跨端同步。豆包与 WorkBuddy 首答遗漏纠错，部分证据缺失。历史分数停用。

V0.3 原型提供四种风格配置、三种注释位置、视觉辅助、按词义的会话反馈与手动阅读支持；使用固定样例，不接入实时模型。

| Host / 宿主 | Observed style / 显示 | Evidence gaps / 缺证与遗漏 |
|---|---|---|
| Grok | Expanded | bank: missing; dictionary: partial |
| Muse | Compact | bank: missing; dictionary: partial |
| Perplexity | Research | longReading: partial; dictionary: partial |
| DeepSeek | Compact | correction: missing; dictionary: partial |
| OpenCode CLI | Developer candidate | dictionary: partial |
| 豆包 / Doubao | Glossary / Hybrid | correction: fail; longReading: partial; dictionary: partial |
| Antigravity | Compact / Developer candidate | bank: missing; dictionary: partial |
| Gemini | Expanded | longReading: partial; dictionary: partial |
| WorkBuddy | Compact + Visuals | correction: fail; dictionary: missing |
| Claude | Compact | dictionary: partial |

状态：partial 部分满足，fail 可见遗漏，missing 缺证。全部宿主高级交互和安装尚未认证。


![浏览器扩展研究概念](website/public/lab/assets/browser-extension.svg)

浏览器扩展仍处于研究阶段，计划主动选择可见文字并在独立面板辅助阅读，尚未实现。

![可移植语言画像概念](website/public/lab/assets/portable-profile.svg)

Reader、Writer、Conversation 的授权画像交换格式已有参考校验；尚无真实跨客户端同步。

### 真实浏览器互动记录

以下 GIF 来自实际 Chromium 原型状态采集；使用固定示例而非实时模型回答，非原生客户端截图。详见 [录制说明](docs/design/product-showcase-v0.11.md)。

| 纠错示例 | 自适应阅读示例 |
| --- | --- |
| ![纠错](website/public/lab/assets/intelligent-correction.gif) | ![阅读](website/public/lab/assets/cefr-reading.gif) |
| ![词汇密度](website/public/lab/assets/adaptive-vocabulary.gif) | ![词典](website/public/lab/assets/word-wise-dictionary.gif) |
| ![辅助密度](website/public/lab/assets/assistance-density.gif) | ![画像](website/public/lab/assets/language-profile.gif) |

| Conversation 等级切换 | 画像授权导出 |
| --- | --- |
| ![等级切换](website/public/lab/assets/conversation-tiers.gif) | ![授权样本 JSON 导出](website/public/lab/assets/profile-consent-export.gif) |
| ![注释模式](website/public/lab/assets/reader-annotation-modes.gif) | ![六种浏览器布局](website/public/lab/assets/reader-device-layouts.gif) |
| ![真实 TXT 导入](website/public/lab/assets/reader-txt-import.gif) | ![真实 EPUB3 导入与章节切换](website/public/lab/assets/reader-epub-import.gif) |

以上新增录制已通过 [Chromium 交互断言与捕获](https://github.com/Jorgut/pareno/actions/runs/47435915251)。EPUB3 使用 PR #18 早期已通过的固定提交，真实生成的无 DRM 样本，不含完整词典包；其余 Reader 操作来自 TXT-only 原型。对话等级为本地样例，不代表第三方 AI 原生 UI。画像导出仅为合成样本，已实际验证下载。

**13 类 V0.2 文档入口（第三方 UI 未认证）：** ChatGPT Chat、ChatGPT Work、Codex、Claude、Claude Code、Gemini、Grok、DeepSeek、Qwen、QwenWork、Cursor、OpenCode、WorkBuddy。未验证宿主使用 Basic；Enhanced / Native 按宿主实际能力验收。

### HTML 体验入口

[Lab 首页源码](website/public/lab/index.html) · [交互展示](website/public/lab/showcase/index.html) · [Reader](website/public/lab/reader/index.html) · [Conversation](website/public/lab/conversation/index.html)。GitHub 文件页显示源码。克隆本展示分支，在仓库根目录运行 `python3 -m http.server 8000 --directory website/public`，打开 `http://localhost:8000/lab/`。官网预览路由尚未部署。

### Dictionary & Readability · 词典及阅读难度（开发中）

![词典与美国年级阅读难度概念](assets/v0.10/dictionary-concept.svg)

*界面概念图；释义为示例，分数基于图中演示计数，不代表实测用户能力。*

| 能力 | 开发版数据与边界 |
| --- | --- |
| 英英词典 | Open English WordNet 2025，完整专项导入验证：107,519 个 synset、185,081 个词汇词义组合；可选离线构建包 |
| 发音与音节 | CMUdict，126,045 个查询键，原始数据及许可随数据包保留 |
| 词汇等级 | CEFR-J 本地 CSV 导入，按词性查询；A1–B2，V1.6 原始档案仍待独立核验 |
| 文本难度 | Flesch-Kincaid 美国年级、Flesch Reading Ease；短文、非纯英文及估算音节会影响结果 |
| 语境匹配 | 优先本地查询；仅在歧义及用户明确授权后使用配置的模型选择已有词义 |
| 自带词典 | 已授权 CSV / JSON / WNDB / CMUdict 文件本地导入；MDict、StarDict 原生二进制格式未实现 |

CEFR 衡量语言能力，Flesch 系列衡量文本难度，个人专业词汇掌握另行记录。四个维度不强制换算。Lexile/ATOS 无已授权供应商，仅保留接口；ACTFL 仅研究参考，不生成官方分数。ECDICT 不随产品分发。

独立浏览器真实运行截图由 [文档视觉验证工作流](.github/workflows/documentation-visuals.yml) 生成，在成功的 Actions 记录中下载 `pareno-documentation-visuals` 产物。实际运行截图与概念图分开，不代表原生 Obsidian 或 ChatGPT 界面已验收。

## 系统架构与隐私

![PARENO 逻辑架构](assets/v0.10/architecture.svg)

![PARENO 数据与隐私流程](assets/v0.10/data-flow.svg)

图中为逻辑架构及目标适配关系，并非所有宿主已完成运行时集成。现有 Obsidian 写作学习记录继续使用本库 `PARENO/Learning Log.md`，开发版词典可显式保存具体词义反馈；浏览器原型在会话内保存状态并支持手动 Markdown 导出。用户画像的持久化、自动评级校准及跨端同步尚未发布。

## Desktop 安装与使用

1. 从 [Desktop 0.9.23 Release](https://github.com/Jorgut/pareno/releases/tag/desktop-0.9.23) 下载 DMG，在 macOS 13 或更高版本安装。
2. 在「系统设置 → 隐私与安全性 → 辅助功能」手动添加并授权 Pareno Desktop。没有授权时无法正常读取焦点输入。
3. 打开 App，配置本地 Ollama 或受支持的云端模型。选择文字或把光标放在可读取的输入区，通过菜单栏或 ⌥⌘G 调用 HUD。
4. 选择检查、翻译或解释；阅读原文、理由及可编辑结果，确认替换或复制。目标 App 的辅助功能支持会影响读取效果。

Desktop 支持中文、English、Русский，原 README 记录 Developer ID 签名与 Apple 公证；尚未上架 Mac App Store。更多信息见 [Desktop 官网](https://pareno.altn.vision/desktop/)。

## Agent Skills 安装及使用

| Skill | 使用场景 |
| --- | --- |
| [pareno-writing](skills/pareno-writing/SKILL.md) | 审校、翻译、研究写作与作者反馈 |
| [pareno-reading](skills/pareno-reading/SKILL.md) | 对已有文章做语言辅助，保留原文 |
| [pareno-conversation](skills/pareno-conversation/SKILL.md) | 日常及专业 AI 对话的语言辅助 |

将对应完整 Skill 目录（包含 references 等文件）复制到支持 Agent Skills 的客户端指定目录，按宿主文档安装，并在会话中明确启用。例如：

- Writing：请用 pareno-writing 审校这篇文章，保持作者语气。
- Reading：请用 pareno-reading 辅助阅读这篇论文，阅读辅助设为 B1，不改动原文。
- Conversation：请启用 pareno-conversation，纠正我的英语，保留专业回答深度并选择性解释难词。

ChatGPT Chat / Work 在支持相应 Skills 的环境才可安装；否则使用 [可选全局指令模板](skills/pareno-conversation/references/AGENTS.snippet.md) 手动配置。Codex 等客户端保留源码、命令及日志原格式。各平台独立启用，能力及数据不会自动跨端同步。

## 体验 V0.10 开发版

### 浏览器阅读原型

获取 [WordNet 完整离线测试包](https://github.com/Jorgut/pareno/actions/runs/47138183641/artifacts/15738994691)（需 GitHub 权限，CI 产物有保存期限），解压后打开 `index.html`，保留随附许可文件。也可自行构建：

```bash
git clone --branch feat/language-layer-v0.1 https://github.com/Jorgut/pareno.git
cd pareno
npm ci
npm run build:reading-demo
```

浏览器打开 `examples/adaptive-reading/dist/index.html`。选择 A1–C2 阅读辅助等级；在离线词典区主动加载随附 CMUdict，完整包中也可加载 WordNet。或导入有权使用的 CSV/JSON 等词典。可导入 CEFR-J、运行 12 题阅读筛查、查词、分析文本易读性以及保存或导出学习反馈。无本地英语语音时保留文字说明；筛查结果不是正式 CEFR 测评。

### Obsidian 开发版词典

在独立测试库安装自己构建的插件（不要覆盖日常使用版本）。选中文本后，命令面板运行 `Open local dictionary and readability`。导入授权数据，选择离线查询或在明确授权后请求模型消歧；保存 known/unfamiliar 词义到现有 Learning Log。原生行内阅读注释与完整持久画像尚未发布。

## 发布与研发路线

| 阶段 | 说明 |
| --- | --- |
| 已发布 · 0.9.x | Desktop 写作 HUD、Obsidian 审校、翻译、学习记录 |
| V0.10 · 开发 | 两个新增 Skill、词典、可读性、初步评级、独立原型及词典命令 |
| V0.11 · 开发 | Reader 多格式文本版与本地书库；真机及完整排版待验收 |
| V0.11 · 规划 | Obsidian 原生连续阅读、注释、TTS、真机与无障碍验收 |
| Conversation V0.2 · 开发 | 统一协议、13 类平台指南；实际平台及 UI 验收待完成 |
| V0.12 · 规划 | 授权持久画像、评级校准及词义准确性研究 |
| V0.13+ · 规划 | macOS、浏览器及其他宿主适配 |
| V1.0 · 目标 | 经验证的 Writing / Reading / Conversation 统一体验 |

[CI 回归记录](https://github.com/Jorgut/pareno/actions/runs/47138182710)（84 项测试通过的基准提交） · [词库专项验证](https://github.com/Jorgut/pareno/actions/runs/47138183641) · [研发路线与验收](docs/research/language-layer/README.md) · [评级研发](docs/research/language-layer/assessment-plan.md) · [词典研发](docs/research/language-layer/dictionary-readability.md) · [数据授权](datasets/ATTRIBUTION.md) · [词库许可](datasets/dictionary/README.md) · [视觉规范与来源](docs/design/visual-identity-v0.10.md)

## 仓库结构（含开发分支专属目录）

```text
src/                        Obsidian 插件及共享语言引擎
desktop/                    macOS Desktop（Swift / SwiftUI + AppKit）
website/                    Astro 官网
skills/                     Writing / Reading / Conversation
datasets/                   独立来源与许可；CMUdict 数据包
examples/adaptive-reading/  可构建浏览器原型
assets/                     已有产品预览与 V0.10 视觉资产
docs/                       研究、设计、开发与验收文档
tests/                      自动化测试
```

Writing Skill 的部分规则通过 `npm run sync:skill` 生成插件提示，修改后需要同步、测试及构建。插件运行时不会读取本机 Skill 文件。保留原有 [写作 Skill](skills/pareno-writing/SKILL.md) 与任务指令边界。

## 已发布功能：写作工作流

| 写作任务 | 如何使用 | 结果 |
| --- | --- | --- |
| 选区或段落检查 | 在正文选中文字，或把光标放在段落内，选择「检查与润色」 | 区分明确错误与可选表达；正文出现可点击标注，侧栏提供最小修改、自然表达及中文解释 |
| 全文审校 | 选择「整篇文章」和「检查与润色」，再点「开始审校」 | 跳过元数据、标题、图片和代码块，分批审校；侧栏结果定位到正文的圆角标记 |
| 翻译 | 选择「翻译」 | 忠实译法和自然表达两版，译文可编辑后插入原文下方 |
| 中英核对 | 选中成对的中英段落，选择「核对中英」 | 检查原意、遗漏、术语和证据强度；只给建议，不自动替换双语原文 |
| 解释表达 | 选择「解释表达」 | 用中文说明语法、词汇和可复用句型 |
| 作者风格 | 选择「作者风格」 | 指出空泛表达、重复转折和论点力度，尽量保留作者声音 |
| 写作对话 | 在侧栏底部输入具体要求 | 围绕当前选区或段落对话；修改稿可编辑、确认后替换；记录写入本库 `PARENO/Conversations/` |

点击正文标记可查看原句、解释、局部修改及可选整段表达。原文改变后，旧标记会失效；替换可以用 Obsidian 的撤销操作恢复。学习卡片单独写入 `PARENO/Learning Log.md`。

Pangram AI 文本检测仍保留为**手动、可选的独立工具**。只有主动点击检测时，当前整篇笔记才会发送给 Pangram；需要独立 API 密钥并可能产生费用。分类结果是估计，不是作者身份的证明。

## Obsidian 安装

### 通过 BRAT 安装（推荐，可更新）

1. 在 Obsidian → **设置 → 第三方插件 → 浏览**，安装 **BRAT**（Obsidian42 - BRAT）。
2. 命令面板运行 **BRAT: Add a beta plugin for testing**，输入 `Jorgut/pareno`。
3. BRAT 会安装最新 GitHub Release；以后在 BRAT 里检查更新，点一下即可升级。

已有手动安装的 PARENO 时，BRAT 会接管同一个 `.obsidian/plugins/pareno/` 目录；升级前建议备份旧文件和设置。

### 手动安装

1. 从 [Obsidian 0.9.0 正式发行](https://github.com/Jorgut/pareno/releases/tag/0.9.0) 获取插件文件（不要把开发分支误认为正式版）。
2. 将正式发行中的 `main.js`、`manifest.json`、`styles.css` 复制到你的库：`.obsidian/plugins/pareno/`。
3. Obsidian → **设置 → 第三方插件**，启用 **PARENO**。已有 PARENO 安装者先备份旧版插件文件与设置。
4. 点击左侧语言图标打开侧栏。在 **PARENO 设置**里选择模型供应方式。

`0.9.0` 起支持 **Obsidian 移动端（iOS / Android）**，桌面端功能不变。桌面版包含本机 Codex、Claude Code、Cursor Agent、OpenCode 的 CLI 接入，以及 Ollama 本机与云端模型；手机上没有本机 Ollama 和 CLI，移动端请使用 **Ollama 云端（ollama.com 密钥）** 或 **兼容 Chat Completions API**，插件在移动端会自动隐藏桌面专属入口。

它不会删除或迁移旧 Archintera Writing Companion 的文件和学习记录；两个插件若同时启用，可能同时显示各自侧栏，建议验证新版本后再停用旧插件。

### 模型选择

- **Ollama · 本机 / 云端**：默认。本机模型直接连接 `http://localhost:11434/v1/chat/completions`，默认 `qwen2.5:7b`；也可加载 ollama.com 的云端模型目录（含免费额度模型），选择云端模型时需要填写 ollama.com API 密钥（在 [ollama.com/settings/keys](https://ollama.com/settings/keys) 创建），请求会发送到 `https://ollama.com`。也可以先在终端运行 `ollama signin`，让云端模型经本机 Ollama 转发；登录后它们会出现在本机模型列表中。本机模型的英文质量取决于所选模型。
- **本机 Agent · Codex / Claude Code / Cursor Agent / OpenCode**：插件自动检测本机已安装的 CLI 并显示版本，使用各 CLI 已有的登录，不读取或复制令牌。可在设置里为每个 CLI 填完整路径；模型留空使用该 Agent 的默认模型。这些调用会把本次文本发送到对应 Agent 的云服务；Codex 工作流**不会同步到 ChatGPT 网站的 Project 或对话记录**。
- **云端 · 兼容 API**：填写 Chat Completions 端点、模型和 API 密钥。API 费用与订阅分开计算。密钥保存在本库插件设置中，不要把该设置提交到公开仓库。

不会从本地模型静默切换到云端。侧栏显示当前模型与发送范围；全文审校须单独选择并点击开始。自动段落审校默认关闭。

## 快捷键与工作流

命令面板搜索 `PARENO`，可使用 **Review selected text / current paragraph**、**Review current article**、**Translate**、**Compare Chinese and English meaning**、**Explain**、**Author voice review** 等命令。到 **设置 → 快捷键** 可自行绑定按键。侧栏对话用 `⌘ / Ctrl + Enter` 发送。

1. 选中内容，或将光标放在段落中。
2. 选择检查范围、任务和模型，点击「开始审校」。
3. 点击正文标注或侧栏列表，阅读原因；可编辑修改稿。
4. 确认替换、保留原文或保存学习卡片。

全文审校最多处理 25 个批次。大型文章请分章节检查。它是语言与表达辅助，不会自动核实报道事实、引用和建筑技术参数。

## 隐私与记录

- 段落任务只发送选区或当前段落；全文任务分批发送文章正文。只有作者主动启动，或在设置中开启自动审校时，才会调用模型。
- 本机 Ollama 只在本机运行；Ollama 云端模型、本机 Agent（Codex / Claude Code / Cursor Agent / OpenCode）和兼容 API 会把本次文本发送到各自服务。Pangram 是独立的主动付费扫描。
- 写作对话按文章保存到本库 `PARENO/Conversations/`；学习卡片保存到 `PARENO/Learning Log.md`。这些文件可能随你的 Obsidian 同步方案同步。
- PARENO 不收集分析遥测。插件内的历史记录不等同于 ChatGPT Project 同步。

## 反馈问题

使用中遇到问题时，可以直接从插件里反馈：

- 侧栏底部点击「反馈问题 ↗」，或在 **设置 → PARENO → 反馈与支持** 里打开反馈窗口。
- 填写反馈类型、问题描述和可选邮箱后点「提交反馈」；反馈经官网 `/api/feedback` 发送到作者的**私有 GitHub 收件库**，**不需要 GitHub 账号**。
- 提交服务不可用时，可以「复制反馈内容」粘贴到邮件或微信，或「在 GitHub 提交」公开 issue。
- 反馈只附带 PARENO 与 Obsidian 版本、平台、模型方式与名称、写作语体和自动审校状态；不会包含笔记内容、文件路径或 API 密钥，只有主动点击提交才会发送。

反馈接口的字段、隐私边界和部署步骤见 [docs/FEEDBACK.md](docs/FEEDBACK.md) 与 [docs/DEPLOY-CLOUDFLARE.md](docs/DEPLOY-CLOUDFLARE.md)。也可以直接在 [GitHub Issues](https://github.com/Jorgut/pareno/issues) 提交。

## 官网

官网：https://pareno.altn.vision

源码在 `website/`（Astro 静态站 + Cloudflare Pages Function 反馈接口），与插件共用反馈收件库。本地构建与部署步骤见 [docs/DEPLOY-CLOUDFLARE.md](docs/DEPLOY-CLOUDFLARE.md)。

## 开发

使用 Node.js 22，与 CI 一致。阅读原型按上方 V0.10 预览中的命令构建。

```bash
npm ci
npm run typecheck
npm test
npm run build
npm run build:reading-demo
```

构建产物是仓库根目录的 `main.js`。如要进行界面测试，请在演示库/演示笔记上先验证，不要直接把未审查的建议用于已发表文章。

## Desktop 开发

```bash
cd desktop
swift build
swift run ParenoDesktop --selftest

# 打包、签名、公证产物见 docs/product/pareno-direct-plan.md
./scripts/build-app.sh
./scripts/build-dmg.sh
```

Desktop 的签名、公证、DMG、Sparkle 更新和 Paddle 接入计划见 [docs/product/pareno-direct-plan.md](docs/product/pareno-direct-plan.md)；当前发布记录见 [Releases](https://github.com/Jorgut/pareno/releases)。

## 许可证

- **Obsidian 插件、website、Agent Skills 与共享代码**：MIT，见 [LICENSE](LICENSE)。
- **Pareno Desktop**：专有软件，源码仅用于开发、审计与构建官方版本；未经许可不得再分发或用于商业产品。见 [desktop/LICENSE](desktop/LICENSE)。

- **第三方词库**：不受项目 MIT 自动授权，见 [数据来源与许可](datasets/ATTRIBUTION.md)、[CMUdict 原始许可](datasets/dictionary/cmudict/LICENSE)、[OEWN 许可](datasets/dictionary/oewn/LICENSE.md) 和 [Princeton WordNet 许可](datasets/dictionary/oewn/WNDB_License.txt)。

### 产品图标体系

<p align="center">
  <img src="brand/pareno-browser-icon.svg" width="88" alt="PARENO Browser"> &nbsp;
  <img src="brand/pareno-conversation-icon.svg" width="88" alt="PARENO Conversation"> &nbsp;
  <img src="brand/pareno-reader-icon.svg" width="88" alt="PARENO Reader"> &nbsp;
  <img src="brand/pareno-dictionary-icon.svg" width="88" alt="PARENO Dictionary">
</p>
<p align="center"><sub>Browser · Conversation · Reader · Dictionary</sub></p>

Browser 与 Conversation V1.3、Reader V1.0 及 Dictionary B2 / R40 V1.3 均为已确认品牌资产，不代表产品已经发布。母品牌、Desktop 与 Writer / Obsidian 保持原有标识。 [图标规范与母版](docs/design/icon-system-v1.3.md).

### 品牌与版权

PARENO（并言）品牌标识、应用图标及原创视觉设计：© 2026 ArchIntera。图标源文件位于 [brand/](brand/)。品牌归属声明不改变现有 MIT、Desktop 专有许可或第三方数据许可，也不追溯撤销已经授予的许可。
