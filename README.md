<div align="center">

<img src="extension/icons/icon128.png" alt="TeleWeb Auto Translate Logo" width="96" height="96" />

# 🌐 TeleWeb Auto Translate

### ⚡ Real-Time Multilingual Auto-Translator for Telegram Web (Web K & Web A)

*Break every language barrier on Telegram Web — auto-detect incoming languages, translate both messages & quoted replies, switch between Bilingual or In-Place Replace mode, and reply in your partner's language with `Alt + T`.*

<p align="center">
  <a href="https://github.com/anhkiet1612/teleweb-auto-translate/releases/latest"><img src="https://img.shields.io/github/v/release/anhkiet1612/teleweb-auto-translate?style=for-the-badge&logo=github&color=22c55e&label=Download%20Release" alt="Latest Release" /></a>
  <a href="https://github.com/anhkiet1612/teleweb-auto-translate/stargazers"><img src="https://img.shields.io/github/stars/anhkiet1612/teleweb-auto-translate?style=for-the-badge&logo=github&color=2481cc" alt="GitHub Stars" /></a>
  <img src="https://img.shields.io/badge/Manifest-V3-2AABEE?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Manifest V3" />
  <img src="https://img.shields.io/badge/Telegram%20Web-Web%20K%20%26%20Web%20A-229ED9?style=for-the-badge&logo=telegram&logoColor=white" alt="Telegram Web K & A" />
  <img src="https://img.shields.io/badge/UI%20Languages-16%20Auto--Localized-10b981?style=for-the-badge&logo=googletranslate&logoColor=white" alt="16 UI Languages" />
  <img src="https://img.shields.io/badge/Zero%20API%20Key-Free%20Out%20of%20the%20Box-f59e0b?style=for-the-badge" alt="Free Out of the Box" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-6366f1?style=for-the-badge" alt="MIT License" /></a>
</p>

<p align="center">
  <a href="#-preview--hình-ảnh-thực-tế"><strong>🖼️ Preview</strong></a>
  &nbsp;&nbsp;•&nbsp;&nbsp;
  <a href="#-english"><strong>🇬🇧 English</strong></a>
  &nbsp;&nbsp;•&nbsp;&nbsp;
  <a href="#-中文"><strong>🇨🇳 简体中文</strong></a>
  &nbsp;&nbsp;•&nbsp;&nbsp;
  <a href="#-tiếng-việt"><strong>🇻🇳 Tiếng Việt</strong></a>
  &nbsp;&nbsp;•&nbsp;&nbsp;
  <a href="#-supported-languages--支持语言--ngôn-ngữ-hỗ-trợ"><strong>🗺️ 28 Languages</strong></a>
  &nbsp;&nbsp;•&nbsp;&nbsp;
  <a href="#-author--contact--liên-hệ"><strong>👨‍💻 Author & Zalo</strong></a>
</p>

</div>

---

<a id="-preview--hình-ảnh-thực-tế"></a>

## 🖼️ Preview · 效果预览 · Hình ảnh thực tế

<div align="center">

| 🎯 Compact Brand Logo & Quick Menu | 💬 Real-Time Chat Translation on Telegram Web |
| :---: | :---: |
| <img src="docs/screenshots/quick-menu-preview.png" alt="TeleWeb Auto Translate Quick Menu" width="280" /> | <img src="docs/screenshots/chat-translation-preview.png" alt="Telegram Web Live Translation Preview" width="460" /> |
| *1 circular brand logo • Blue/White toggle buttons • Searchable native language picker • Auto-matches your Chrome language* | *Instant auto language detection • Bilingual or Replace mode • Translates messages & quoted replies* |

</div>

---

## ✨ Why TeleWeb Auto Translate?

| Feature / Tính năng | ❌ Chrome Built-in Translate | ✅ TeleWeb Auto Translate |
| :--- | :---: | :---: |
| Works on Telegram Web's virtualized infinite scroll (`Web K` & `Web A`) | ❌ Breaks / freezes | ✅ Built specifically for Telegram DOM |
| Auto-detects mixed languages inside the same group chat | ❌ Single page language only | ✅ Per-message auto language inference |
| Translates **quoted reply boxes** (`.reply` & `.EmbeddedMessage`) | ❌ Often skipped | ✅ Translates main message + reply quote |
| **Bilingual** (below) AND **In-Place Replace** (overwrite original) | ❌ Overwrites & breaks React/Solid | ✅ Safe non-destructive toggle + `Original` flip |
| Translates **your own outgoing draft** into partner's language (`Alt + T`) | ❌ Not supported | ✅ Instant 2-way translation in chat box |
| Auto-localized UI + native language names for global users | ❌ N/A | ✅ 16 UI languages + 28 native endonyms |
| Zero API key needed + fallback + optional OpenAI / DeepSeek / Ollama | ❌ Locked to one engine | ✅ Google + MyMemory fallback + Custom AI |

---

<a id="-english"></a>

## 🇬🇧 English

### 👋 About the Project & Creator

Hello world! I'm **Lê Đình Kiệt**, and I co-created **TeleWeb Auto Translate** together with AI to solve an everyday pain point for global Telegram Web users: communicating smoothly across borders when built-in browser translators fail on Telegram Web's dynamic, virtualized chat engine.

Designed from day one for **users worldwide**, this lightweight **Manifest V3** extension (Chrome / Edge / Brave / Chromium) automatically adapts its interface to **your own language**, displays every language in its **native script**, and works right out of the box with **zero API key required**.

### 🚀 Core Features

- 🌍 **Auto-Localized Global UI & Native Language Names**:
  - Automatically detects your browser / Telegram language (16 built-in UI languages with English fallback) and dynamically adapts whenever you pick your target language.
  - Every language in the searchable picker is written in its own native name (`English`, `简体中文`, `繁體中文`, `Tiếng Việt`, `日本語`, `한국어`, `Русский`, `Español`, `Français`, `Deutsch`, `العربية`, `ไทย`...) — no guessing required.
- 🔀 **Two Intuitive Language Modes**:
  - **`All → Yours`**: Automatically infers the source language of any incoming message and translates it straight into your language.
  - **`1 Lang → Yours`**: Lock a specific source language when translating specialized chats.
- 🎨 **Two Clean Display Modes (Instant Live Switch)**:
  - **`Bilingual`**: Shows the translation cleanly underneath each message with the detected source language badge, 1-click Copy, and Collapse toggle.
  - **`Replace`**: Replaces the original text directly inside the bubble while preserving timestamps (`19:01`) and Telegram's reactive DOM — flip back to **`Original`** anytime in 1 click.
- 💬 **Translates Quoted Replies Too**:
  - Automatically extracts and translates quoted reply boxes above messages on both **Web K** and **Web A**, supporting both *Bilingual* and *Replace* modes.
- 🎯 **Single Compact Brand Logo & Quick Toggle Menu (No Bloated Toolbar Popup)**:
  - Just **one sleek circular brand logo button** (Google Translate / MyMemory / Custom AI) floating unobtrusively on Telegram Web, with a green dot when Auto-Translate is active.
  - Click it (or click the extension icon in Chrome's toolbar) to open a tight **`256px`** popover menu featuring:
    - **Blue / White toggle buttons** for **ON/OFF**, **Auto-translate**, and **Translate replies** (with concise helper hints & hover tooltips).
    - **Custom inline searchable language picker** that never glitches or closes unexpectedly.
    - **1-click Engine switcher**, **Translate all**, **Clear cache**, and **Input translator**.
- ⌨️ **Two-Way Chat Shortcut (`Alt + T`)**:
  - Automatically remembers each chat partner's language. Type in your own language in Telegram's composer and press **`Alt + T`** (or click `Input → ...`) to translate your draft before hitting Enter.
- ⚡ **Multi-Engine + Smart Caching**:
  - Primary **Google Translate** running inside the MV3 Service Worker (cleanly bypasses Telegram Web CSP, completely free).
  - Automatic **MyMemory** fallback + optional **Custom AI API** (OpenAI, DeepSeek, Gemini OpenAI-compatible, or local Ollama).
  - Built-in **LRU Cache** + `IntersectionObserver` concurrency queue (max 3 parallel requests) so scrolling stays butter-smooth.

### 📦 Installation (1 Minute)

1. Click the green **`<> Code` → `Download ZIP`** button on GitHub (or run `git clone https://github.com/anhkiet1612/teleweb-auto-translate.git`) and unzip it.
2. Open **`chrome://extensions/`** (or **`edge://extensions/`** / **`brave://extensions/`**).
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select the **`extension`** folder inside the project.
5. Open (or press **`F5`** to reload) **`https://web.telegram.org/`**.

### 🧭 How to Use

| Action | How to do it |
| :--- | :--- |
| **Translate a single message (+ its reply quote)** | Click the **`Translate`** pill underneath any foreign message |
| **Open / Close Quick Menu** | Click the circular brand logo button on Telegram Web (or the extension icon in Chrome's toolbar) |
| **Enable Auto-Translate** | Open Quick Menu → click **`Auto-translate`** (turns **Blue** when ON, **White** when OFF) |
| **Switch Bilingual vs Replace** | Open Quick Menu → click **`Bilingual`** or **`Replace`** (updates translated messages live without re-fetching!) |
| **Translate your own reply before sending** | Type in Telegram's message box → press **`Alt + T`** (or click **`Input → ...`** in the menu) |
| **Retranslate a message** | Double-click the language badge (`简体中文 → English`) below any translated message |
| **Use OpenAI / DeepSeek / Ollama** | Open Quick Menu → select **`AI`** → enter Endpoint URL, API Key (blank for local Ollama), Model → click **`Save`** |

---

<a id="-中文"></a>

## 🇨🇳 简体中文

### 👋 项目与作者简介

你好！我是 **Lê Đình Kiệt（黎庭杰）**。我与 AI 共同开发了 **TeleWeb Auto Translate**，专门解决 Telegram Web 重度用户的真实痛点：浏览器自带的整页翻译在 Telegram Web 的虚拟滚动聊天界面中经常失效、卡顿或破坏排版。

本项目从零开始即面向**全球用户**打造，采用轻量级 **Manifest V3** 架构（支持 Chrome / Edge / Brave 等 Chromium 浏览器），完整兼容 **Telegram Web K**（`web.telegram.org/k/`）与 **Telegram Web A**（`web.telegram.org/a/`），**无需 API Key，安装即用**。

### 🚀 核心功能亮点

- 🌍 **全球化自动多语言界面 & 母语显示**：
  - 自动识别浏览器 / Telegram 语言（内置 16 种界面语言，默认英文回退），并在切换目标语言时同步适配界面。
  - 菜单内所有语言均以**各自母语名称**显示（`English`、`简体中文`、`繁體中文`、`Tiếng Việt`、`日本語`、`한국어`、`Русский`、`Español` 等），内置搜索框秒选语言，再也不用猜！
- 🔀 **直观的双语言模式**：
  - **`全部 → 我的`**：自动推断对方消息的源语言，直接翻译为你的语言。
  - **`指定 → 我的`**：固定选择 1 种源语言翻译为你的语言。
- 🎨 **双显示模式（实时秒切，无需重复请求）**：
  - **`双语对照`**：在消息下方优雅展示译文，带识别语言标签、一键复制与折叠按钮。
  - **`替换原文`**：直接在聊天气泡内原位替换为译文，完整保留时间（`19:01`）且不破坏 Telegram 状态，一键点击 **`原文`** 随时切回。
- 💬 **同步翻译引用回复（Reply）**：
  - 自动提取并翻译消息上方的引用回复框（全面兼容 Web K 与 Web A），同时支持「双语对照」和「替换原文」。
- 🎯 **极简圆形品牌图标 + 蓝白高亮快捷菜单（彻底移除臃肿弹窗）**：
  - 页面仅保留一个精致的圆形品牌图标（Google / MyMemory / AI），绿点实时指示自动翻译状态。
  - 点击图标（或点击浏览器工具栏扩展图标）即可展开 **`256px`** 小巧菜单：
    - **蓝/白开关按钮**：**开/关**、**自动翻译**、**翻译引用**（开启高亮蓝色、关闭洁净白色，并附简短说明文字）。
    - **内嵌可搜索语言选择器**：彻底告别原生下拉框误关闭与深色模式刺眼问题。
    - 一键切换翻译引擎、**翻译全部**、**清除缓存**与**输入框翻译**。
- ⌨️ **双向聊天快捷键（`Alt + T`）**：
  - 自动记忆每位聊天对象的语言。在输入框输入中文后按下 **`Alt + T`**，直接将草稿翻译成对方语言再发送！
- ⚡ **多引擎免费开箱即用 + 智能缓存**：
  - 默认通过 MV3 后台 Service Worker 调用 **Google 翻译**（自动绕过 Telegram Web CSP 限制，完全免费）。
  - 内置 **MyMemory** 自动故障回退，同时支持自定义 **OpenAI 兼容 AI 接口**（OpenAI / DeepSeek / Gemini / 本地 Ollama）。
  - 内置 **LRU 缓存**与视口按需翻译队列，上下高速滚动流畅零卡顿。

### 📦 一分钟快速安装

1. 在 GitHub 点击绿色 **`<> Code` → `Download ZIP`** 下载并解压（或 `git clone https://github.com/anhkiet1612/teleweb-auto-translate.git`）。
2. 在浏览器打开 **`chrome://extensions/`**（Edge 打开 **`edge://extensions/`**）。
3. 开启右上角的 **开发者模式（Developer mode）**。
4. 点击 **加载已解压的扩展程序（Load unpacked）**，选择项目里的 **`extension`** 文件夹。
5. 打开或按 **`F5`** 刷新 **`https://web.telegram.org/`** 即可开始使用！

### 🧭 使用指南

| 操作 | 使用方法 |
| :--- | :--- |
| **单条翻译（含引用回复）** | 点击外语消息下方的 **`翻译`** 按钮 |
| **打开 / 关闭快捷菜单** | 点击页面上的圆形品牌图标，或点击浏览器工具栏扩展图标 |
| **开启自动翻译 / 翻译引用** | 打开菜单 → 点击 **`自动翻译`** 或 **`翻译引用`**（蓝色 = 开启，白色 = 关闭） |
| **切换双语对照 / 替换原文** | 打开菜单 → 点击 **`双语对照`** 或 **`替换原文`**（已翻译消息实时切换） |
| **将自己的回复译成对方语言** | 在 Telegram 输入框打字 → 按 **`Alt + T`**（或点击菜单中的 **`输入框 → ...`**） |
| **使用 OpenAI / DeepSeek / Ollama** | 打开菜单 → 点击 **`AI`** → 填写接口地址、API Key（本地 Ollama 留空）与模型名 → 点击 **`保存`** |

---

<a id="-tiếng-việt"></a>

## 🇻🇳 Tiếng Việt

### 👋 Giới thiệu dự án & Tác giả

Xin chào mọi người! Mình là **Lê Đình Kiệt** — người đã cùng AI xây dựng bộ tiện ích **TeleWeb Auto Translate** nhằm phục vụ nhu cầu dịch thuật thực tế cho cộng đồng dùng **Telegram Web** trên toàn thế giới.

Nếu bạn hay dùng Telegram Web để trò chuyện với bạn bè, đối tác, khách hàng hoặc cộng đồng quốc tế, chắc chắn bạn từng khó chịu vì **Google Translate mặc định của Chrome không hoạt động ổn định trên Telegram Web** (do Telegram dùng danh sách cuộn ảo và nhiều ngôn ngữ lẫn lộn trong cùng 1 nhóm). **TeleWeb Auto Translate** được tạo ra để giải quyết dứt điểm vấn đề đó — nhẹ, mượt, chuẩn **Manifest V3**, hỗ trợ đầy đủ cả **Telegram Web K** (`web.telegram.org/k/`) và **Telegram Web A** (`web.telegram.org/a/`), cài xong chạy ngay **miễn phí không cần API key**.

### 🚀 Tính năng nổi bật

- 🌍 **Chuẩn quốc tế — Tự động nhận diện ngôn ngữ người dùng & Tên bản địa**:
  - Tự bắt ngôn ngữ của trình duyệt / Telegram (tích hợp sẵn **16 ngôn ngữ giao diện**, tự fallback tiếng Anh) và tự chuyển đổi ngôn ngữ menu ngay khi bạn chọn ngôn ngữ đích của mình.
  - Danh sách 28 ngôn ngữ hiển thị bằng **tên gốc của từng quốc gia** (`English`, `简体中文`, `繁體中文`, `Tiếng Việt`, `日本語`, `한국어`, `Русский`, `Español`, `Français`, `Deutsch`...) kèm ô tìm kiếm nhanh ngay trong menu.
- 🔀 **2 chế độ chọn ngôn ngữ cực dễ hiểu**:
  - **`Tất cả → Bạn`**: tự suy luận ngôn ngữ gốc của mọi tin nhắn nước ngoài rồi dịch thẳng sang ngôn ngữ của bạn.
  - **`1 ngôn ngữ → Bạn`**: khóa cố định 1 ngôn ngữ gốc để dịch sang ngôn ngữ của bạn.
- 🎨 **2 chế độ hiển thị linh hoạt (đổi tức thì không cần gọi lại API)**:
  - **`Song ngữ`**: hiển thị bản dịch gọn gàng ngay bên dưới tin nhắn gốc kèm nhãn ngôn ngữ, nút sao chép và thu gọn.
  - **`Thay chữ gốc`**: đè thẳng bản dịch vào vị trí chữ gốc trong bong bóng chat (giữ nguyên giờ gửi `19:01`, không làm lỗi Telegram), có nút **`Bản gốc`** bấm 1 phát xem lại câu gốc bất cứ lúc nào.
- 💬 **Dịch luôn cả câu rep (khung trích dẫn)**:
  - Tự động nhận diện và dịch cả nội dung khung reply phía trên tin nhắn (cả Web K và Web A), hỗ trợ trọn vẹn cả chế độ **Song ngữ** và **Thay chữ gốc**.
- 🎯 **1 nút logo tròn gọn nhẹ + Menu nút bấm xanh/trắng trực quan**:
  - Bỏ hoàn toàn popup to đùng ở thanh tiện ích Chrome! Trên Telegram Web chỉ có **1 nút tròn logo hãng dịch** (Google / MyMemory / AI) kèm chấm xanh báo trạng thái Tự dịch.
  - Bấm vào logo (hoặc bấm icon tiện ích trên thanh Chrome) sẽ mở menu nhỏ gọn (`256px`):
    - **Nút bấm bật/tắt xanh dương (BẬT) / trắng (TẮT)** rõ ràng cho **BẬT/TẮT tổng**, **Tự động dịch**, **Dịch câu rep** kèm dòng chú thích ngắn dễ hiểu.
    - **Bộ chọn ngôn ngữ có tìm kiếm nằm ngay trong menu**, chọn mượt trên Windows/Mac, không bao giờ bị văng.
    - Đổi hãng dịch 1 chạm, nút **Dịch tất cả**, **Xóa cache**, và **Dịch ô chat**.
- ⌨️ **Phím tắt `Alt + T` dịch ngược ô chat để trả lời**:
  - Tự nhớ ngôn ngữ gốc của đối phương trong từng cuộc chat. Bạn chỉ cần gõ tiếng Việt vào ô nhập tin nhắn rồi nhấn **`Alt + T`** (hoặc bấm nút `Ô chat → ...`), tiện ích tự dịch sang ngôn ngữ của họ ngay trong ô chat trước khi gửi!
- ⚡ **Đa bộ máy dịch & Không cần API Key**:
  - Mặc định chạy **Google Dịch** qua Background Service Worker (vượt hoàn toàn giới hạn CSP của Telegram Web, miễn phí 100%).
  - Tự động dự phòng sang **MyMemory** nếu Google tạm lỗi, và hỗ trợ thêm **Custom AI API** (OpenAI, DeepSeek, Gemini OpenAI-compatible, Ollama chạy local).
  - Có **LRU Cache** + hàng đợi theo vùng nhìn thấy (`IntersectionObserver`) giúp cuộn tin nhắn cực mượt, không dịch lặp lại.

### 📦 Hướng dẫn cài đặt (1 phút)

1. Bấm nút xanh **`<> Code` → `Download ZIP`** ở đầu trang GitHub này rồi giải nén (hoặc chạy `git clone https://github.com/anhkiet1612/teleweb-auto-translate.git`).
2. Mở trình duyệt **Chrome / Edge / Brave / Cốc Cốc** và nhập vào thanh địa chỉ:
   - Chrome / Brave / Cốc Cốc: **`chrome://extensions/`**
   - Microsoft Edge: **`edge://extensions/`**
3. Bật công tắc **Developer mode (Chế độ dành cho nhà phát triển)** ở góc trên bên phải.
4. Bấm **Load unpacked (Tải tiện ích đã giải nén)** → chọn thư mục **`extension`** nằm bên trong thư mục vừa giải nén.
5. Mở (hoặc bấm **`F5`** tải lại) trang **`https://web.telegram.org/`** là dùng được ngay!

### 🧭 Cách sử dụng chi tiết

| Nhu cầu | Thao tác |
| :--- | :--- |
| **Dịch 1 tin nhắn (kèm câu rep)** | Bấm nút **`Dịch`** ngay bên dưới tin nhắn nước ngoài |
| **Mở / Đóng menu nhanh** | Bấm nút tròn logo hãng dịch trên Telegram Web (hoặc bấm icon tiện ích trên thanh Chrome) |
| **Bật Tự động dịch / Dịch câu rep** | Mở menu → bấm nút **`Tự động dịch`** hoặc **`Dịch câu rep`** (**Xanh dương** = đang BẬT, **Trắng** = đang TẮT) |
| **Đổi Song ngữ ↔ Thay chữ gốc** | Mở menu → bấm **`Song ngữ`** hoặc **`Thay chữ gốc`** (các tin đã dịch đổi giao diện ngay lập tức) |
| **Dịch tiếng Việt bạn gõ sang tiếng đối phương** | Gõ tiếng Việt vào ô nhập tin nhắn Telegram → nhấn **`Alt + T`** (hoặc bấm nút **`Ô chat → ...`**) |
| **Dịch lại 1 tin nhắn** | Nhấn đúp chuột vào nhãn ngôn ngữ (VD: `简体中文 → Tiếng Việt`) dưới tin nhắn |
| **Dùng AI (OpenAI / DeepSeek / Ollama)** | Mở menu → chọn **`AI`** → điền Endpoint URL, API Key (để trống nếu dùng Ollama local), tên Model → bấm **`Lưu`** |

---

<a id="-supported-languages--支持语言--ngôn-ngữ-hỗ-trợ"></a>

## 🗺️ Supported Languages · 支持语言 · Ngôn ngữ hỗ trợ

All **28 translation languages** appear in their native scripts, with **16 built-in auto-localized UI languages** (marked with ⭐):

| Native Name | Code | Native Name | Code | Native Name | Code | Native Name | Code |
| :--- | :---: | :--- | :---: | :--- | :---: | :--- | :---: |
| ⭐ **English** | `EN` | ⭐ **简体中文** | `ZH` | ⭐ **繁體中文** | `ZH-TW` | ⭐ **Tiếng Việt** | `VI` |
| ⭐ **日本語** | `JA` | ⭐ **한국어** | `KO` | ⭐ **Русский** | `RU` | ⭐ **Українська** | `UK` |
| ⭐ **Español** | `ES` | ⭐ **Français** | `FR` | ⭐ **Deutsch** | `DE` | ⭐ **Português** | `PT` |
| **Italiano** | `IT` | ⭐ **ไทย** | `TH` | ⭐ **Bahasa Indonesia** | `ID` | **Bahasa Melayu** | `MS` |
| ⭐ **العربية** | `AR` | **हिन्दी** | `HI` | ⭐ **Türkçe** | `TR` | **Polski** | `PL` |
| **Nederlands** | `NL` | **Svenska** | `SV` | **Ελληνικά** | `EL` | **עברית** | `HE` |
| **ភាសាខ្មែរ** | `KM` | **ລາວ** | `LO` | **မြန်မာ** | `MY` | **Filipino** | `TL` |

---

<a id="-architecture--kiến-trúc"></a>

## 🧩 Architecture & Development · Kiến trúc & Kiểm thử

```mermaid
flowchart LR
    TG["Telegram Web K / Web A DOM"] --> AD["telegram-adapter.js\n(Message + Reply Extractor)"]
    AD --> LD["lang-detect.js\n(Local Script & Lang Hint)"]
    LD --> UI["ui-renderer.js\n(Bilingual / Replace / Mini Menu)"]
    UI -->|chrome.runtime.sendMessage| SW["MV3 Service Worker\n(Bypasses Telegram CSP)"]
    SW --> CA["LRU Cache\n(Memory + chrome.storage.local)"]
    CA -->|Cache Miss| TR["translator.js\n(Google GTX -> MyMemory -> Custom AI)"]
    TR -->|Translated + Detected Lang| UI
```

### Project Structure

```text
teleweb-auto-translate/
├── extension/                       # Ready-to-load Chrome MV3 Extension (no build step!)
│   ├── manifest.json                # Manifest V3 + i18n default_locale
│   ├── _locales/                    # Chrome Web Store & chrome://extensions i18n
│   ├── icons/                       # Crisp PNG icons (16, 32, 48, 128)
│   └── src/
│       ├── shared/
│       │   ├── constants.js         # 28 native endonyms & locale-aware defaults
│       │   ├── i18n.js              # 16 auto-localized UI dictionaries
│       │   └── lang-detect.js       # Fast local script & language classifier
│       ├── background/
│       │   ├── cache.js             # Two-tier LRU + chrome.storage.local cache
│       │   ├── translator.js        # Google GTX + MyMemory fallback + Custom AI
│       │   └── service-worker.js    # MV3 background worker + toolbar icon toggle
│       └── content/
│           ├── loader.js            # Isolated-world ES module bootstrapper
│           ├── telegram-adapter.js  # Web K & Web A DOM + reply + replace helpers
│           ├── ui-renderer.js       # Brand logo launcher, toggle buttons, inline picker
│           ├── content.js           # Observers, auto-queue, Alt+T composer translator
│           └── styles.css           # Native-feeling Light & Dark mode CSS
├── scripts/
│   └── generate-icons.mjs           # Zero-dependency Node.js PNG icon generator
├── tests/                           # Automated unit, DOM (jsdom), & live smoke tests
├── LICENSE                          # MIT License
└── package.json
```

### Run Automated Tests

```bash
npm install
npm test            # Offline unit + Telegram Web K & Web A DOM tests
npm run test:live   # Live smoke test against Google Translate
npm run test:all    # Run entire test suite
```

---

<a id="-author--contact--liên-hệ"></a>

## 👨‍💻 Author & Contact · 作者联系 · Tác giả & Liên hệ

<div align="center">

### **Lê Đình Kiệt**
*Creator & Co-built with AI — Building practical tools for a borderless web*

| Channel / Kênh | Contact / Thông tin |
| :--- | :--- |
| 📱 **Zalo / Phone (SĐT)** | **`0359217137`** |
| 🐙 **GitHub** | [@anhkiet1612](https://github.com/anhkiet1612) |
| 📦 **Repository** | [anhkiet1612/teleweb-auto-translate](https://github.com/anhkiet1612/teleweb-auto-translate) |

If this extension helps you chat across languages on Telegram Web, please consider giving it a **⭐ Star** on GitHub!  
Nếu bộ tiện ích này giúp ích cho công việc và giao tiếp hằng ngày của bạn, hãy tặng dự án **1 ⭐ Star** ủng hộ mình nhé!

</div>

---

## 📄 License

Distributed under the **[MIT License](LICENSE)** © 2026 **Lê Đình Kiệt**. Free for personal & open-source use.
