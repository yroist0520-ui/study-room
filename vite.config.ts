import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import { execSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

/**
 * 读取当前 Git 提交信息，用于生产版本号注入。
 *
 * 没有 Git 仓库时回退为 'local'，保证 `npm run build` 在任何环境下都能成功。
 */
function readGitCommit(): string {
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim()
  } catch {
    return 'local'
  }
}

/** 读取当前 Git 分支名。 */
function readGitBranch(): string {
  try {
    return execSync('git rev-parse --abbrev-ref HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim()
  } catch {
    return 'unknown'
  }
}

/**
 * 构建期注入的版本信息。
 *
 * 会写入 `dist/version.json`，供部署平台与运维查看当前线上版本；
 * 同时通过 `import.meta.env.VITE_*` 暴露给前端，用于「关于」页面与错误上报。
 */
function buildVersionInfo() {
  const pkg = JSON.parse(
    execSync('cat package.json', { stdio: ['ignore', 'pipe', 'ignore'] }).toString(),
  ) as { version: string }

  const builtAt = new Date().toISOString()
  return {
    version: pkg.version,
    commit: readGitCommit(),
    branch: readGitBranch(),
    builtAt,
  }
}

export default defineConfig(() => {
  const versionInfo = buildVersionInfo()

  // 部署基路径：GitHub Pages 项目站点是 /<repo>/，自定义域名根部署是 /。
  // 由环境变量 VITE_BASE_PATH 决定，缺省为根路径。
  const rawBase = process.env.VITE_BASE_PATH?.trim() || '/'
  const base = rawBase.startsWith('/') ? rawBase : `/${rawBase}`
  const normalizedBase = base.endsWith('/') ? base : `${base}/`

  return {
    // 资源、路由与 Service Worker 都必须跟随同一个基路径。
    base: normalizedBase,
    define: {
      __APP_VERSION__: JSON.stringify(versionInfo.version),
      __BUILD_COMMIT__: JSON.stringify(versionInfo.commit),
      __BUILD_BRANCH__: JSON.stringify(versionInfo.branch),
      __BUILD_TIME__: JSON.stringify(versionInfo.builtAt),
      __WB_BASE_PATH__: JSON.stringify(normalizedBase),
    },
    plugins: [
      // 移除 Vite 默认注入的 crossorigin 属性。
      // 原因：带 crossorigin 的模块脚本会发送 Origin 头；部分反向代理
      // （如当前部署平台）要求每个请求都携带访问码，Origin 请求会被 403 拒绝，
      // 导致模块脚本与预加载全部失败，页面卡在加载态。
      // 本项目资源与页面同源，不需要 CORS 模式。
      {
        name: 'study-room-strip-crossorigin',
        apply: 'build',
        enforce: 'post',
        transformIndexHtml: {
          order: 'post',
          handler(html) {
            return html.replace(/ crossorigin(?=[\s>])/g, '')
          },
        },
      },
      // 把部署基路径注入到 404.html。
      // GitHub Pages 返回 404.html 时地址栏仍是用户请求的深层路径，
      // 运行时无法推导站点根目录，只能在构建期写入。
      // 注意：public/ 下的文件不经过 transformIndexHtml，必须在 writeBundle 里改写。
      {
        name: 'study-room-404-base',
        apply: 'build',
        enforce: 'post',
        writeBundle(options) {
          const outDir = options.dir ?? 'dist'
          const target = path.resolve(outDir, '404.html')
          if (!existsSync(target)) return
          const html = readFileSync(target, 'utf8')
          if (!html.includes('__BASE_URL__')) return
          writeFileSync(target, html.replace(/__BASE_URL__/g, normalizedBase), 'utf8')
        },
      },
      // 把版本信息写入 dist/version.json，方便部署后快速确认线上版本。
      {
        name: 'study-room-version-info',
        apply: 'build',
        generateBundle() {
          this.emitFile({
            type: 'asset',
            fileName: 'version.json',
            source: JSON.stringify(versionInfo, null, 2),
          })
        },
      },
      react(),
      tailwindcss(),
      VitePWA({
        // 手写 Service Worker：src/sw.ts
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'sw.ts',

        // 开发环境不注册 Service Worker。
        // 原因：dev server 的模块热替换与 SW 缓存语义不一致，
        // 容易出现「代码已更新但页面仍读旧缓存」的假象。
        // 离线与 PWA 能力统一在生产构建（vite preview）上验证。
        devOptions: {
          enabled: false,
        },

        // 更新策略：prompt —— 新版本准备好后不自动接管，
        // 由前端弹出提示，用户确认后再更新，避免打断正在进行的学习。
        registerType: 'prompt',

        injectRegister: false, // 自行注册，便于控制更新提示时机。

        manifest: {
          // start_url / scope / id 跟随部署基路径：
          // 部署在子路径时若写死 '/'，安装到主屏后启动会跳到站点根目录而不是应用。
          id: normalizedBase,
          name: 'STUDY ROOM',
          short_name: 'Study Room',
          description:
            'Find your quiet place. A little space for focus, reflection and growth.',
          lang: 'zh-CN',
          dir: 'ltr',
          start_url: normalizedBase,
          scope: normalizedBase,
          display: 'standalone',
          orientation: 'any',
          theme_color: '#F7F6F2',
          background_color: '#F7F6F2',
          categories: ['education', 'productivity', 'lifestyle'],
          icons: [
            {
              src: '/icons/pwa/icon-192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/icons/pwa/icon-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/icons/pwa/icon-192-maskable.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'maskable',
            },
            {
              src: '/icons/pwa/icon-512-maskable.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
          // 快捷方式：直达常用页面（图标复用应用图标，避免额外资源）。
          shortcuts: [
            {
              name: '开始学习',
              short_name: '学习',
              description: '直接进入沉浸式自习室',
              url: `${normalizedBase}room/private`,
              icons: [{ src: '/icons/pwa/icon-192.png', sizes: '192x192' }],
            },
            {
              name: '学习任务',
              short_name: '任务',
              description: '查看与创建学习任务',
              url: `${normalizedBase}study/tasks`,
              icons: [{ src: '/icons/pwa/icon-192.png', sizes: '192x192' }],
            },
            {
              name: '个人中心',
              short_name: '我的',
              description: '同步状态与个人偏好',
              url: `${normalizedBase}profile`,
              icons: [{ src: '/icons/pwa/icon-192.png', sizes: '192x192' }],
            },
          ],
        },

        // 预缓存清单包含哪些产物。
        // globPatterns 决定哪些文件进入 App Shell；
        // 场景图片/视频/人物素材都不在其中，交给 Service Worker 的运行时缓存按需管理。
        injectManifest: {
          globPatterns: ['**/*.{js,css,html,woff2,svg,png,ico}'],
          globIgnores: [
            '**/node_modules/**',
            '**/scenes/**',
            '**/companions/**',
            '**/ambience/**',
            '**/music/**',
            '**/*.webm',
            '**/*.mp4',
            '**/*.wav',
            '**/*.map',
          ],
          // 最大预缓存文件体积：超过 2MB 的文件不预缓存，避免安装时下载过多。
          maximumFileSizeToCacheInBytes: 2 * 1024 * 1024,
        },
      }),
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      // 监听所有网卡，供部署平台的反向代理访问。
      host: '0.0.0.0',
      port: 5173,
      // 部署平台的域名不在 localhost 白名单里，需要放行 Host 头校验。
      allowedHosts: true,
    },
    preview: {
      host: '0.0.0.0',
      allowedHosts: true,
    },
    build: {
      rollupOptions: {
        output: {
          // 将体积较大的第三方库拆成独立 chunk，避免入口包过大。
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined
            if (id.includes('framer-motion') || id.includes('motion-dom') || id.includes('motion-utils')) return 'motion'
            if (id.includes('@tanstack')) return 'query'
            if (id.includes('dexie')) return 'database'
            if (id.includes('react-router') || id.includes('@remix-run')) return 'router'
            if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('scheduler')) return 'react'
            if (id.includes('workbox')) return 'workbox'
            return undefined
          },
        },
      },
    },
  }
})
