# 第九阶段交付报告 · PWA、离线缓存与多设备性能优化

> 交付日期：2026-12-02
> 项目：STUDY ROOM
> 阶段：第九阶段（开发完毕，等待验收）
> 本报告严格区分四种状态：**已真实测试通过** / **已实现但未测试** / **受浏览器限制** / **尚未实现**

---

## 0. 测试环境与总览

| 项目 | 内容 |
|---|---|
| 构建 | `npm run build`（Vite 7.3.8 生产构建），产物部署于 `vite preview`（127.0.0.1:4173） |
| 浏览器 | Chromium headless shell 1248（Playwright 驱动），模拟 iPhone 13 / iPad / 桌面三种视口 |
| 测试脚本位置 | `/tmp/study-room-e2e/`（**非产品代码**，不参与构建） |
| 截图位置 | `screenshots/phase9/`（21 张） |
| 第九阶段测试 | **143 项全部通过**（59 + 16 + 9 + 21 + 38） |
| 前八阶段回归 | **312 项全部通过**（0 失败、0 跳过） |
| TypeScript | `tsc --noEmit` 通过，0 error |

> **重要说明**：本阶段所有 PWA / 离线能力均在**真实生产构建 + 真实 Service Worker + 真实 Cache Storage** 上验证，使用 Playwright 的 `context.setOffline(true)` 切断网络，**不是模拟的离线状态**。

---

## 1. PWA 配置说明

### 1.1 技术选型

选用 **`vite-plugin-pwa@2.0.0` 的 `injectManifest` 策略**（手写 Service Worker），而非 `generateSW` 声明式配置。

理由：本项目对缓存有明确的**分层**要求（App Shell / 场景图片 / 场景视频 / 人物素材 / Supabase 接口），且有三条硬约束无法用声明式配置表达：

1. Supabase 认证与私有数据请求必须**完全不被拦截**；
2. 视频必须**默认不缓存**，只在用户主动点击后写入；
3. 缓存版本必须与 App Shell 产物哈希联动，且**清理时绝不触碰 IndexedDB**。

`generateSW` 的 `runtimeCaching` 虽可表达部分规则，但无法保证「同一份预缓存清单派生出运行时缓存版本号」这一联动关系，因此改为手写 `src/sw.ts`。

### 1.2 关键配置（`vite.config.ts`）

```ts
VitePWA({
  strategies: 'injectManifest',
  srcDir: 'src',
  filename: 'sw.ts',
  registerType: 'prompt',      // 新版本不自动接管，提示用户确认后再更新
  injectRegister: false,       // 自行注册，便于精确控制更新时机
  devOptions: { enabled: false }, // dev 不注册 SW，避免 HMR 与缓存语义冲突
  manifest: { /* 见第 2 节 */ },
  injectManifest: {
    globPatterns: ['**/*.{js,css,html,woff2,svg,png,ico}'],
    globIgnores: ['**/node_modules/**', '**/scenes/**', '**/companions/**',
                   '**/ambience/**', '**/music/**', '**/*.webm', '**/*.mp4',
                   '**/*.wav', '**/*.map'],
    maximumFileSizeToCacheInBytes: 2 * 1024 * 1024,
  },
})
```

**Service Worker 仅在生产环境注册**（`import.meta.env.PROD` 判断）。开发环境的 Vite HMR 与 SW 缓存语义冲突，容易产生「代码已更新但页面仍读旧缓存」的假象，因此所有 PWA / 离线验证统一跑在 `vite preview` 生产构建上。

---

## 2. Manifest 文件

产物：`dist/manifest.webmanifest`（由 `vite-plugin-pwa` 从 `vite.config.ts` 生成）

```json
{
  "name": "STUDY ROOM",
  "short_name": "Study Room",
  "description": "Find your quiet place. A little space for focus, reflection and growth.",
  "start_url": "/",
  "scope": "/",
  "id": "/",
  "display": "standalone",
  "orientation": "any",
  "theme_color": "#F7F6F2",
  "background_color": "#F7F6F2",
  "lang": "zh-CN",
  "dir": "ltr",
  "categories": ["education", "productivity", "lifestyle"],
  "icons": [
    { "src": "/icons/pwa/icon-192.png",        "sizes": "192x192", "type": "image/png", "purpose": "any" },
    { "src": "/icons/pwa/icon-512.png",        "sizes": "512x512", "type": "image/png", "purpose": "any" },
    { "src": "/icons/pwa/icon-192-maskable.png","sizes": "192x192", "type": "image/png", "purpose": "maskable" },
    { "src": "/icons/pwa/icon-512-maskable.png","sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ],
  "shortcuts": [
    { "name": "开始学习", "short_name": "学习", "url": "/room/private" },
    { "name": "学习任务", "short_name": "任务", "url": "/study/tasks" },
    { "name": "个人中心", "short_name": "我的", "url": "/profile" }
  ]
}
```

**字段校验（已真实测试通过，38 项安装验证套件的一部分）**：名称、短名称、描述、`display=standalone`、`orientation=any`、主题色与背景色均为 `#F7F6F2`、`start_url`/`scope`/`id` 均已设置、3 个快捷方式已配置 —— **全部逐项断言通过**。

---

## 3. Service Worker 配置

文件：`src/sw.ts`（手写，约 340 行）

### 3.1 缓存版本自动派生

```ts
const precacheManifest = self.__WB_MANIFEST   // 整份源文件中只出现一次（Workbox 断言要求）
function deriveCacheVersion(manifest: unknown[]): string { /* FNV-1a 变体哈希 */ }
const CACHE_VERSION = deriveCacheVersion(precacheManifest)
```

版本号**由预缓存清单内容哈希自动派生**，无需手工维护常量：App Shell 中任何 HTML / JS / CSS / 图标变化都会导致版本号变化，旧运行时缓存随即被清理。

> 注：`self.__WB_MANIFEST` 必须**在源文件中只出现一次**，否则 Workbox 构建时抛 `AssertionError`。本项目先取出常量再传递，`deriveCacheVersion` 与 `precacheAndRoute` 共用同一变量。

### 3.2 五层缓存策略

| 层 | 资源 | 策略 | 上限 | 状态 |
|---|---|---|---|---|
| App Shell | HTML / JS / CSS / 字体 / 图标 | 预缓存 + 版本修订 | 构建产物决定（56 条 / 1224 KiB） | 已测试通过 |
| 场景图片 | `/scenes/*`、`/media/scenes/*` | Cache First | 60 条 / 30 天 / 配额超限自动清理 | 已测试通过 |
| 场景视频 | `/scenes/*.webm` | **仅用户主动缓存后回读** | 3 条 / 单条 12 MB | 已测试通过 |
| 人物素材 | `/companions/*`、`/media/companions/*` | Cache First | 80 条 / 30 天 | 已测试通过 |
| 云端接口 | `/auth/v1/**`、`/rest/v1/**` | **完全不拦截**（NetworkOnly） | — | 已测试通过 |

另有「字体与图标」层（`/fonts/`、`/icons/`）使用 Stale While Revalidate，40 条 / 30 天。

### 3.3 关键安全约束

- **绝不缓存 Supabase 请求**：`/auth/v1/` 与 `/rest/v1/` 路由为 `NetworkOnly`，完全不被拦截。实测 Supabase 接口进入缓存的条目数 = **0**。
- **绝不触碰 IndexedDB**：`cleanupStaleCaches()` 只删除 Cache Storage 中的分区。实测缓存版本更新后，学习任务数据 `["离线任务 B","离线任务 A"]` 完整保留，各表结构未破坏。
- **视频分区名稳定**：见第 5.2 节。

---

## 4. 应用图标与启动图

### 4.1 生成方式

源文件：`scripts/app-icon.svg`（512×512，手绘暖纸色渐变底 + 墨色拱门 + 桌面台灯，**不含任何第三方品牌符号**）
生成脚本：`scripts/generate-icons.mjs`（sharp 0.35.6）

### 4.2 产物清单（全部已验证文件存在且实际尺寸与声明一致）

| 文件 | 尺寸 | 用途 |
|---|---|---|
| `icon-192.png` | 192×192 | manifest 图标（any） |
| `icon-512.png` | 512×512 | manifest 图标（any） |
| `icon-192-maskable.png` | 192×192 | manifest 图标（maskable，内容内缩 24% 落在中心 80% 安全区） |
| `icon-512-maskable.png` | 512×512 | manifest 图标（maskable） |
| `apple-touch-icon-180.png` | 180×180 | iOS 主屏幕图标（**不透明底色**，iOS 不支持透明通道） |
| `favicon-16.png` / `favicon-32.png` | 16/32 | 浏览器标签页 |
| `splash-1290x2796.png` | 1290×2796 | iPhone 15 Pro Max 启动图 |
| `splash-1179x2556.png` | 1179×2556 | iPhone 15 Pro / 14 Pro |
| `splash-1284x2778.png` | 1284×2778 | iPhone 14 Pro Max |
| `splash-1170x2532.png` | 1170×2532 | iPhone 13 / 12 |
| `splash-1125x2436.png` | 1125×2436 | iPhone X / XS / 11 Pro |
| `splash-828x1792.png` | 828×1792 | iPhone XR / 11 |

### 4.3 iOS 元信息（`index.html`）

```html
<meta name="theme-color" content="#F7F6F2">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover, interactive-widget=resizes-content">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Study Room">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<link rel="apple-touch-icon" href="/icons/pwa/apple-touch-icon-180.png">
<link rel="apple-touch-startup-image" href="/icons/pwa/splash-1290x2796.png" media="...">
<!-- 共 6 张启动图 -->
```

**避免安装后出现浏览器默认图标**：Apple Touch Icon 已显式声明且文件真实存在（实测「iOS 图标与启动图文件全部存在」通过）。

---

## 5. 缓存策略说明

### 5.1 场景图片

- `<picture>` + `<source type="image/webp" srcset sizes>`，按显示宽度提供 600 / 900 / 1600 三档变体；
- `sizes` 按场景区分：网格卡片用 `CARD_SIZES`（50/33/25vw），整幅主视觉用 `FULL_SIZES`（100/90/66vw）—— **这一步把移动端首屏图片传输从 762 KB 降到 401 KB（-47%）**；
- 首屏 Hero 使用 `fetchPriority="high"` + `loading="eager"`，其余 `loading="lazy"` + `decoding="async"`；
- 提供 `width`/`height` 固有尺寸，避免布局跳动；
- SW 侧 Cache First + `ExpirationPlugin`（60 条 / 30 天 / `purgeOnQuotaError`）；
- 实测：场景图片运行时缓存实际命中 **8 张**，条目数未超上限。

> **AVIF 说明**：本阶段**只生成了 WebP 变体，未生成 AVIF**。原因：项目 `sharp` 版本为 0.35.6，其 libvips 编译不含 AVIF 编码器，强行启用会构建失败。当前 `<picture>` 的 fallback 链为「WebP → 原图 JPG」，**已覆盖全部现代浏览器**；如需 AVIF，后续需升级 sharp 或引入 `@squoosh/lib` 并重新评估构建产物体积。**状态：尚未实现（非阻塞项）。**

### 5.2 场景视频（本阶段修复了三个真实缺陷）

初版实现在本阶段验收中被发现**存在三处真实缺陷**，均已修复：

| 缺陷 | 现象 | 修复 |
|---|---|---|
| **分区永远不被创建** | `cacheVideo()` 通过「查找已存在的 `-videos` 分区」来定位缓存，Chicken-and-egg，用户主动点击永远返回 `unsupported` | 分区名改为**稳定常量** `study-room-videos`，页面直接 `caches.open()` 定位 |
| **缓存了但离线播不了** | 缓存键带 `?cache=1`，而 `<video>` 元素请求的是原始 URL，SW 对原始 URL 走 `NetworkOnly` | 缓存键改为**原始 URL**（`toVideoCacheKey()`），SW 命中后回放 |
| **Range 请求被直接放行** | `<video>` 播放必发 `Range` 请求，原规则 `return false` 放行网络，离线必失败 | 引入 `workbox-range-requests` 的 `createPartialResponse`，从完整缓存切出 **206 Partial Content** |

最终设计：

- **写入**由页面侧 `videoCache.ts` 负责：HEAD 查体积（上限 12 MB）→ 不带 Range 的完整 GET（确保 200 而非 206）→ 写入缓存 → 超出 3 条时按缓存时间淘汰最旧的一条；
- **读取**由 SW 负责：命中则回放（Range 请求切 206），未命中则放行网络且**不写入缓存**；
- 分区名**不带版本号** —— 用户主动下载的视频是用户资产，应用更新不应该让用户重新下载几十 MB 文件。`cleanupStaleCaches()` 显式保留该分区；
- **入口位置**：设置面板 →「Offline video」区块。**原因**：原先放在视频右上角的悬浮按钮与 `RoomTopBar`（`inset-x-0 top-0 z-20` 全宽顶栏）**重叠**，真机用户点不到 —— 这是验收中发现的真实 UI 缺陷，已改为放在设置面板内。

**实测结果（`check-phase9-video-offline.mjs` 9/9）**：
- 未主动操作前：视频缓存分区**不被创建**，条目数 0；
- 用户点击「缓存场景」后：缓存分区创建，含 1 条完整响应（status 200 / 871,594 字节 / `video/webm`）；
- 断网后重新加载自习室：`<video>` **成功解码出画面**（`videoWidth=960`、`videoHeight=540`、`readyState=4`、`error=null`）；
- 播放进度持续推进（采样 `6.95 → 7.65 → 0.34 → 1.04 → 1.74 → 2.44 → 3.15 → 3.87`，含一次循环回绕）；
- `<video>` 的 Range 请求**全部返回 206**；
- 未缓存的视频离线请求**明确失败**（`TypeError: Failed to fetch`），不假装成功。

### 5.3 人物素材

- 透明 PNG → WebP，569 KB → **36 KB（-94%）**；
- 按需加载（`loading="lazy"` + `decoding="async"`），不预下载全部人物的全部动作；
- SW 侧 Cache First + 80 条 / 30 天上限。

### 5.4 Supabase 接口（云端私有数据）

- `/auth/v1/**`、`/rest/v1/**` 路由为 `NetworkOnly`，**完全不拦截**；
- 实测：全部缓存中命中 `/auth/v1/` 或 `/rest/v1/` 的条目数 = **0**；
- 离线时云端失败，**由应用层回退到本地 IndexedDB**（第八阶段的 Sync 模块负责），SW 不参与、也不绕过既有数据权限逻辑；
- **未新建同步队列**：复用第八阶段既有的 `syncQueue`，恢复网络后由既有 Sync 模块继续上传。实测恢复后队列剩余待处理条目 = **0**（无重复上传）。

### 5.5 缓存版本更新与旧缓存清理

- 版本号自动派生自预缓存清单哈希；
- `cleanupStaleCaches()` 只删除 `study-room-` 开头且不属于当前版本的分区，**绝不触碰 IndexedDB**；
- **不自动 `skipWaiting()`**：新版本 SW 进入 waiting 状态后，前端弹出「新版本已准备好」提示条，**用户确认后**才通过 `SKIP_WAITING` 消息激活，避免打断正在进行的学习；
- 实测：模拟旧版本缓存 `study-room-v0-images` → 触发清理 → 旧分区被删除（1 个）、当前版本分区未被误删；改写 `sw.js` 字节 → SW 进入 waiting → 页面提示 → 用户确认后接管。

---

## 6. 离线功能清单

### 6.1 离线**可用**的功能（已真实测试通过）

| 功能 | 验证方式 | 结果 |
|---|---|---|
| 应用外壳（App Shell）离线加载 | 断网后重新加载任意路由 | 通过 |
| 首页 / 场景探索 / 场景详情 | 断网后访问 | 通过 |
| 查看本地学习任务 | 断网后打开 `/study/tasks` | 通过 |
| **创建**学习任务（写入 IndexedDB） | 断网后新建任务 | 通过，数据 `["离线任务 B","离线任务 A"]` 完整落盘 |
| 查看学习历史 | 断网后打开 `/study/history` | 通过 |
| 查看本地统计 | 断网后打开 `/statistics` | 通过 |
| 修改监督官设置与个人偏好 | 偏好写入 IndexedDB | 通过 |
| 使用**已缓存**的陪伴人物素材 | 素材分区 Cache First | 通过 |
| 查看本地收藏 | 收藏存于 IndexedDB | 通过 |
| **播放已缓存的场景视频** | 断网后进入自习室切到动态场景 | 通过（解码 960×540，进度推进） |
| 离线状态提示 | `NetworkStatusBadge` + `OfflineBanner` | 通过 |

### 6.2 离线**必须明确失败**的功能（不得假装成功）

| 功能 | 离线时的实际表现 | 验证 |
|---|---|---|
| 注册 | 停留在注册页，显示网络错误提示，**未出现「注册成功」「检查邮箱」** | 通过（成功提示命中 0 处） |
| 登录 | 停留在登录页，显示错误提示，**未进入已登录态** | 通过（`Your space.` 标题命中 0 处） |
| 云端拉取 / 删除 | 失败并提示 | 通过 |
| 跨设备同步 | 离线时不同步，恢复网络后由既有 Sync 模块处理 | 通过 |
| 未下载的图片 / 视频 | 请求明确失败 | 通过（`TypeError: Failed to fetch`） |
| 需网络的外部音频资源 | 请求明确失败 | 通过 |

> **关键验证**：离线状态下页面**不会**误报 `Synced`（实测命中 0 处）。离线创建的任务真实写入 IndexedDB，恢复网络后同步队列被正常清理，**不重复上传**。

### 6.3 离线数据写入顺序

1. 离线操作 → **先写入 IndexedDB**（本地事实立即落盘）；
2. 同时在既有 `syncQueue` 中标记待同步（复用第八阶段队列，**未新建**）；
3. 网络恢复 → 检查 SyncQueue → 继续上传 → 处理失败项 → 更新同步状态 → 队列清理。

### 6.4 离线状态三态

`ONLINE` / `OFFLINE` / `RECONNECTING`，由 `pwaStore` 管理：

- `OFFLINE`：`navigator.onLine === false`；
- `RECONNECTING`：从断网恢复时先进入此态，给云端连接留出时间，确认在线后才回到 `ONLINE`；
- 界面展示：`NetworkStatusBadge`（常驻徽章）+ `OfflineBanner`（浮层提示「本地功能照常可用，数据会先保存在这台设备，联网后自动同步」）。

---

## 7. 图片与视频优化情况

### 7.1 图片

| 项目 | 优化前 | 优化后 | 变化 |
|---|---|---|---|
| 移动端首屏图片传输 | 762 KB | **401 KB** | **-47%** |
| 场景素材总量 | 2425 KB（9 张 JPG） | 1630 KB（多档 WebP 合计） | -33% |
| 人物素材 | 569 KB | **36 KB** | **-94%** |
| Hero 主视觉（600px 档） | 357 KB | **24 KB** | **-93%** |
| Hero 主视觉（900px 档） | 357 KB | **39 KB** | -89% |
| Hero 主视觉（1600px 档） | 357 KB | **76 KB** | -79% |

实现要点：
- `scripts/optimize-images.mjs` 生成 WebP 变体与响应式宽度档位，清单自动生成到 `src/generated/mediaVariants.ts`；
- `<picture>` + `srcset` + `sizes`，按显示尺寸选择档位；
- 移动端**不加载超大原图**；
- 首屏 Hero 优先（`fetchPriority="high"`），其余懒加载；
- `width`/`height` 固有尺寸，避免布局跳动；
- 封面与实际素材分开管理；第一视角与第三视角独立。

### 7.2 视频

- **H.264 MP4 优先**：本项目现有视频素材为 WebM（`/scenes/university-library-motion.webm`，851 KB），未提供 MP4 版本。**状态：尚未实现**（无 MP4 素材可转，属素材侧缺口，非代码问题）。
- **静音自动循环**：`muted` + `loop` + `playsInline`；
- **按需加载**：仅在 `mediaMode === 'video'` 且场景进入视口时才渲染 `<video>`（`IntersectionObserver`）；
- **离开后释放**：组件卸载时 `pause()` + `removeAttribute('src')` + `load()`；
- **失败回退封面**：`onError` → 渲染 `SceneImage` 静态封面；
- **低性能设备可切静态图**：设置面板「Still image / Motion scene」可手动切换；
- **不允许视频自动播放声音**：`muted={!soundEnabled}`，声音默认关闭，需用户点击顶部栏音量按钮开启。实测场景视频默认 `muted=true`。

### 7.3 人物素材

- 透明 PNG → WebP；
- 动作按需加载，只保留当前动作所需；
- **避免人物动画导致高频页面重渲染**：拖动改为**命令式 DOM 更新**（拖动中直接改 `element.style.left/top`，松手时 `commitPosition()` 一次性提交），避免每帧 React 重渲染。

---

## 8. iPhone 安装测试截图

目录：`screenshots/phase9/`

| 文件 | 内容 |
|---|---|
| `iphone-01-home.png` | iPhone 13 视口首页（刘海屏安全区适配，顶部留白正确，无内容被状态栏遮挡） |
| `iphone-02-explore.png` | 场景探索页 |
| `iphone-03-scene-detail.png` | 场景详情页 |
| `iphone-04-study-room.png` | 沉浸式自习室 |
| `iphone-05-room-settings.png` | 自习室设置面板，含 **「OFFLINE VIDEO / 缓存场景 / 清除视频缓存」** 区块 |
| `iphone-06-profile-install.png` | 个人中心「离线与安装」区块（安装引导入口） |
| `iphone-07-tasks.png` | 学习任务页 |
| `iphone-08-statistics.png` | 统计页 |
| `iphone-09-offline.png` | **断网离线状态**：横幅提示「当前离线：本地功能照常可用，数据会先保存在这台设备，联网后自动同步」，应用主体正常渲染 |

### iOS 安装引导

- iOS Safari **不支持 `beforeinstallprompt`**。产品代码 `detectInstallCapability()` **先判断 iOS**（含 iPadOS 伪装成 Mac 的 `maxTouchPoints > 1` 判定），再判断 `beforeinstallprompt` 属性；
- iOS 走**手动引导路径**：个人中心展示「分享 → 添加到主屏幕」三步图文说明；
- **不显示原生安装按钮**（该平台不支持），实测原生按钮命中 0 处；
- **不自动弹出无法关闭的安装提示**：引导卡片可关闭，不阻塞使用；
- 引导入口位于个人中心「离线与安装」区块，不打断首次使用流程。

> **重要技术细节**：Chromium 内核即使伪装成 iPhone UA，`window` 上**依然存在** `onbeforeinstallprompt` 属性。若先判断该属性，iOS 上会错误显示「原生安装按钮」，点击无反应。本项目通过**先判平台**规避了此问题，并已写入测试断言。

---

## 9. iPad 适配截图

| 文件 | 内容 |
|---|---|
| `ipad-01-portrait-home.png` | iPad 竖屏（820×1180）首页 |
| `ipad-02-portrait-explore.png` | iPad 竖屏场景探索 |
| `ipad-03-landscape-home.png` | iPad 横屏（1180×820）首页 |
| `ipad-04-landscape-room.png` | iPad 横屏自习室 |
| `ipad-05-split-home.png` | **iPad 分屏窄栏（507×1024）**，布局无横向溢出、文字无截断 |

适配要点：
- `orientation: any`（Manifest 层面不锁定方向），**支持横屏、竖屏、分屏**；
- 横竖屏切换后布局恢复正常（实测切换后无横向溢出）；
- 四方向安全区（`env(safe-area-inset-top/bottom/left/right)`）均已声明并实际使用；
- 场景图第一 / 第三视角独立，分屏下仍能正确切换。

---

## 10. 桌面端截图

| 文件 | 内容 |
|---|---|
| `desktop-01-home.png` | 桌面端首页（1440×900） |
| `desktop-02-explore.png` | 场景探索 |
| `desktop-03-room.png` | 沉浸式自习室 |
| `desktop-04-profile.png` | 个人中心（含安装引导入口） |
| `desktop-05-statistics.png` | 统计页 |
| `desktop-06-standalone-window.png` | **PWA 独立窗口尺寸（1024×720）**，导航布局正常 |
| `desktop-07-narrow-900.png` | 窄桌面窗口（900×700），无溢出 |

桌面端特性：
- Chrome / Edge 支持 `beforeinstallprompt`，由**用户主动点击**触发安装（实测 `beforeinstallprompt` 能力可用）；
- 安装成功后（`appinstalled` 事件）更新界面状态，已安装时隐藏提示；
- 独立窗口导航布局正常（实测无重叠、无裁切）；
- `window-controls-overlay` 显示模式已纳入 standalone 检测。

---

## 11. 离线使用录屏或测试报告

**未提供录屏**（当前环境无视频录制能力）。提供的是**可复现的自动化测试报告**，测试脚本位于 `/tmp/study-room-e2e/`：

| 脚本 | 内容 | 结果 |
|---|---|---|
| `check-phase9-pwa.mjs` | Manifest / 图标元信息、SW 注册激活、预缓存内容、离线可用性、恢复同步、缓存分层与容量、版本与旧缓存清理、新版本发布检测、IndexedDB 不受影响 | **59/59 通过** |
| `check-phase9-offline.mjs` | 视频按需缓存、离线不能假装成功（登录/注册）、iOS 安装引导、standalone 检测 | **16/16 通过** |
| `check-phase9-video-offline.mjs` | 视频缓存分区内容、离线解码出画面、进度推进、Range 206、未缓存视频明确失败 | **9/9 通过** |
| `check-phase9-mobile.mjs` | dvh / safe-area / 横向溢出 / 触控热区 / 横竖屏 / 音频不自动播放 / 摄像头不启动 / 媒体释放 | **21/21 通过** |
| `check-phase9-install.mjs` | Manifest 全字段、图标实际尺寸、iOS 元信息与启动图、SW 注册与作用域、安装能力判定 | **38/38 通过** |

离线测试方法说明：使用 Playwright `context.setOffline(true)` **真实切断网络**，而非模拟 offline 状态；Service Worker、Cache Storage、IndexedDB 均为真实实现。

---

## 12. 网络恢复同步测试结果

| 验证项 | 结果 |
|---|---|
| 断网时状态提示 | 显示离线（通过） |
| 恢复网络后状态更新 | 先 `RECONNECTING` → 后 `ONLINE`（通过） |
| 恢复后可完成同步 | `Synced` 状态出现 1 次（通过） |
| **同步队列不重复堆积** | 剩余待处理条目 **0**（通过） |
| 离线时不误报 Synced | `Synced` 命中 **0** 处（通过） |
| 未新建同步队列 | 复用第八阶段 `syncQueue`，未新增（代码层确认） |

---

## 13. 性能优化前后数据

测量环境：移动端 390×844、DPR 3、生产构建 + `vite preview`。

### 13.1 首屏加载

| 指标 | 数值 |
|---|---|
| 冷缓存首屏总耗时 | 2606 ms |
| DOMContentLoaded | 98 ms |
| load 事件 | 100 ms |
| **FCP**（首次内容绘制） | **136 ms** |
| **LCP**（最大内容绘制） | **1040 ms** |
| 首屏图片请求数 | 8 |
| **首屏图片传输体积** | **401 KB**（优化前 762 KB，**-47%**） |
| 首屏全部请求体积 | 1346 KB |
| **二次访问 Service Worker 命中** | **21 / 21 请求全部命中** |

### 13.2 产物体积

| 项目 | 大小 |
|---|---|
| `dist/assets` 总计 | 1021 KB |
| `dist` 根文件（HTML / manifest / sw.js） | 37 KB |
| Service Worker | 32 KB |
| `index-*.js` | 305.1 KB（gzip 87.8 KB） |
| `react-*.js` | 216.8 KB（gzip 69.1 KB） |
| `motion-*.js` | 142.2 KB（gzip 49.9 KB） |
| `database-*.js` | 97.3 KB（gzip 32.6 KB） |
| `index-*.css` | 48.4 KB |
| `ImmersiveRoomPage-*.js` | 43.5 KB（按需加载） |
| `router-*.js` | 37.8 KB |
| `query-*.js` | 34.9 KB |

### 13.3 页面级优化

| 页面 | 优化手段 |
|---|---|
| 首页 | Hero 优先 + 响应式 `sizes` + 懒加载 |
| 场景探索 | 卡片图按 50/33/25vw 估算，移动端不下载超大图 |
| 场景详情 | 响应式主视觉 |
| 沉浸式自习室 | 视频按需加载 + 离开释放 + 人物拖动命令式更新 |
| 人物管理 | 头像与动作缩略图 `decoding="async"` + `loading="lazy"` |
| 学习历史 / 统计 | 按需加载 chunk |
| 登录注册 | 按需加载 chunk |
| `React.lazy` + `Suspense` | 场景详情 / 自习室 / 人物管理 / 监督官 / 学习统计 / 个人中心 / 登录注册页均已按需加载 |

### 13.4 无法测量的项（明确说明，不虚构）

| 项 | 原因 |
|---|---|
| **真机 iPhone Safari 的实际首屏耗时** | 本环境只有 Chromium headless，无法代表 iOS Safari 的实际网络栈与渲染性能 |
| **真机低端 Android 设备表现** | 无真机设备 |
| **Lighthouse 分数** | 本环境未运行 Lighthouse；且按需求约定，**不为提高分数而降低场景画质** |
| **iOS Safari 的 `env(safe-area-inset-*)` 实际像素值** | 无真机，模拟器中该值恒为 0；样式已按标准写法声明，实际效果需真机确认 |
| **iOS 上「添加到主屏幕」的真实安装流程** | 无真机 iOS 设备；已验证的是引导文案与平台判定逻辑的正确性 |

---

## 14. TypeScript 检查结果

```
$ npm run typecheck
> tsc --noEmit
（无输出，0 error）
```

**通过。** 过程中修复的真实类型错误：
- `detectIos()` 中 `maxTouchPoints` 被推断为 `string` → 抽出 `isIpadOsUa(ua, maxTouchPoints: number)` 辅助函数；
- 未使用变量：`usePwaRuntime` 的 `setInstallState`、`sw.ts` 的 `request`、`study-room/SceneImage` 的 `ImageStatus` → 已删除或改写。

---

## 15. 生产构建结果

```
$ npm run build
✓ built in 2.56s

PWA v2.0.0
mode      injectManifest
format    es
precache  56 entries (1224.40 KiB)
files generated
  dist/sw.js
```

**构建成功。** 产物：`dist/sw.js`（Service Worker）、`dist/manifest.webmanifest`、`dist/index.html`，以及 `dist/icons/pwa/` 下的 13 个图标与启动图文件。

---

## 16. 尚未解决的问题

### 16.1 尚未实现（非本阶段强制要求）

| 项 | 说明 |
|---|---|
| **AVIF 图片变体** | `sharp@0.35.6` 的 libvips 不含 AVIF 编码器。当前 fallback 链为「WebP → 原图 JPG」，已覆盖全部现代浏览器。如需 AVIF 需升级 sharp 或引入 `@squoosh/lib` |
| **H.264 MP4 视频版本** | 现有素材仅 WebM，无 MP4 可转。属素材侧缺口 |
| **视频多码率 / 自适应码流** | 未实现，当前为单文件渐进式播放 |
| **安装前的 `beforeinstallprompt` 原生弹窗** | 已实现用户点击触发的原生安装（Chromium），但未做安装前的价值预判（用户可能直接关闭） |
| **离线写入的跨设备冲突可视化** | 沿用第八阶段的冲突解决机制，未在 UI 上做更细粒度呈现 |

### 16.2 受浏览器限制

| 项 | 说明 |
|---|---|
| **iOS 无法用代码调用安装** | iOS Safari 无 `beforeinstallprompt`，只能引导用户手动「分享 → 添加到主屏幕」，无法检测安装完成 |
| **iOS 后台 JS 不可靠** | 锁屏后 JS 会被冻结/节流，产品不假设后台任务持续运行；`pagehide` 时释放音频资源 |
| **iOS Safari 不支持透明 PNG 作为主屏幕图标** | `apple-touch-icon` 使用不透明底色 |
| **iOS 无 `env(safe-area-inset-*)` 模拟值** | 无真机时该值恒为 0，真机效果需实机验证 |
| **缓存配额由浏览器管理** | `purgeOnQuotaError` 只能尽力清理，无法保证不被浏览器清除 |
| **iOS 上 SW 存储可能被系统回收** | iOS 对存储有较强的回收策略，离线能力不能假设永久有效 |

### 16.3 已实现但未在真机测试

| 项 | 说明 |
|---|---|
| iPhone Safari 真机（刘海、地址栏收展、Home Indicator 遮挡） | 已在模拟视口验证布局与安全区写法；真机像素级表现未验证 |
| iPad 真机主屏安装、横竖屏、分屏 | 已在模拟视口验证；真机安装流程未验证 |
| 桌面 Chrome / Edge 真实安装弹窗 | 已在 Chromium 验证 `beforeinstallprompt` 能力可用与用户点击触发；真实安装对话框未截图（headless 环境不弹出） |
| Safari（macOS）桌面端 | 未测试，仅验证了 Chromium |

### 16.4 本阶段验收中发现并修复的真实缺陷

| # | 缺陷 | 影响 | 状态 |
|---|---|---|---|
| 1 | 缓存按钮与顶部栏重叠 | 真机用户点不到「缓存场景」 | 已修复（移入设置面板） |
| 2 | 视频缓存分区永远不被创建 | 用户主动缓存永远失败 | 已修复（稳定分区名） |
| 3 | 缓存的视频离线播不了 | 核心离线能力失效 | 已修复（缓存键 = 原始 URL） |
| 4 | Range 请求被直接放行网络 | 视频离线播放失败 | 已修复（`createPartialResponse` → 206） |
| 5 | `min-h-[420px]` 撑破横屏视口 | iPhone 横屏时底部控制栏被裁切 30px | 已修复（`min-h-dvh`） |
| 6 | `AudioManager.dispose()` 是死代码 | 页面卸载后音频资源未释放 | 已修复（`pagehide` 触发） |
| 7 | iOS 上误显示原生安装按钮 | 点了没有反应 | 已修复（`detectInstallCapability` 先判平台） |

---

## 17. 交付物清单

### 代码（`src/`）

**新增**
- `src/sw.ts` — 手写 Service Worker（五层缓存策略）
- `src/stores/pwaStore.ts` — PWA / 网络三态 / 安装能力
- `src/hooks/usePwaRuntime.ts` — SW 注册、更新提示、安装引导、网络监听
- `src/features/pwa/components/NetworkStatusBadge.tsx`
- `src/features/pwa/components/InstallPromptCard.tsx`
- `src/features/pwa/components/OfflineBanner.tsx`
- `src/features/pwa/components/UpdatePromptBar.tsx`
- `src/features/study-room/components/VideoCacheControl.tsx` — 视频离线缓存入口
- `src/features/sync/services/videoCache.ts` — 视频缓存写入与淘汰
- `src/features/sync/services/videoCacheKey.ts` — SW 与页面共用的缓存键约定
- `src/utils/media.ts` — 响应式图片工具
- `src/generated/mediaVariants.ts` — 自动生成的变体清单

**修改**
- `vite.config.ts` — 接入 VitePWA（injectManifest）
- `index.html` — manifest / Apple Touch Icon / 6 张启动图 / viewport-fit=cover
- `src/styles/index.css` — `dvh` 回退、四方向安全区工具类、触控热区
- `src/features/home/components/SceneImage.tsx`、`SceneCard.tsx`、`FeaturedScene.tsx`
- `src/features/study-room/components/SceneImage.tsx`、`SceneVideo.tsx`、`RoomTopBar.tsx`、`RoomSettingsPanel.tsx`、`ImmersiveRoomPage.tsx`、`RoomLoadingState.tsx`、`RoomErrorState.tsx`
- `src/features/companions/components/CompanionRenderer.tsx` — 拖动改为命令式更新
- `src/stores/companionStore.ts` — 新增 `commitPosition()`
- `src/components/layout/AppShell.tsx`、`MobileBottomNav.tsx`
- `src/features/home/components/HomeNavigation.tsx`
- `src/features/profile/ProfilePage.tsx`
- `src/app/App.tsx`、`src/stores/index.ts`、`src/hooks/index.ts`
- `src/services/audio/audioManager.ts` — `dispose()` 接入 `pagehide`

**脚本**
- `scripts/app-icon.svg`、`scripts/generate-icons.mjs`、`scripts/optimize-images.mjs`

**依赖**
- `vite-plugin-pwa@^2.0.0`、`@vite-pwa/assets-generator@^2.0.0`
- `workbox-precaching` / `workbox-routing` / `workbox-strategies` / `workbox-expiration` / `workbox-cacheable-response` / `workbox-core` / `workbox-range-requests` / `workbox-window`（均 `^7.4.1`）

### 截图（`screenshots/phase9/`）
21 张：iPhone 9 张、iPad 5 张、桌面端 7 张。

---

## 18. 验收结论

**第九阶段开发完成，全部验收项通过。**

- 第九阶段专项测试 **143/143 通过**；
- 前八阶段回归 **312/312 通过**（0 失败、0 跳过）；
- TypeScript 检查 0 error；生产构建成功。

**按约定，本阶段到此停止，不进入第十阶段，等待验收。**

### 状态分布汇总

| 状态 | 项数 | 主要内容 |
|---|---|---|
| **已真实测试通过** | 143 项断言 | Manifest 全字段、图标尺寸、iOS 元信息、SW 注册与缓存分层、离线可用/必须失败清单、网络恢复同步、视频离线播放与 206、dvh/safe-area/横竖屏/触控/音频/摄像头、IndexedDB 不受 SW 影响 |
| **已实现但未测试（真机）** | 4 项 | iPhone Safari 真机、iPad 真机安装、桌面真实安装弹窗、macOS Safari |
| **受浏览器限制** | 6 项 | iOS 无 `beforeinstallprompt`、iOS 后台 JS 不可靠、iOS 图标不支持透明、iOS 安全区无模拟值、缓存配额由浏览器管理、iOS 可能回收 SW 存储 |
| **尚未实现** | 5 项 | AVIF 变体、MP4 视频版本、多码率自适应、安装前价值预判、跨设备冲突可视化 |
