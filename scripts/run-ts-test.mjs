// 用 esbuild 把 TS 测试脚本打包成可执行的 ESM，并在 Node 中运行。
// 目的：不引入 vitest/jest 等重量级测试框架，也能对真实源码做集成级回归测试。
import { build } from 'esbuild'
import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = resolve(process.cwd())
const entry = process.argv[2] ?? 'scripts/check-phase10-scope.ts'

// 产物必须放在项目内，否则 Node 无法解析项目 node_modules 中的依赖。
const outDir = resolve(root, '.tmp-tests')
mkdirSync(outDir, { recursive: true })
const outfile = join(outDir, 'bundle.mjs')

await build({
  entryPoints: [resolve(root, entry)],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  outfile,
  external: ['fake-indexeddb', 'fake-indexeddb/auto'],
  alias: {
    '@': resolve(root, 'src'),
  },
  // Vite 的 import.meta.env 在 Node 中不存在，这里注入空配置，避免模块加载即报错。
  define: {
    'import.meta.env': JSON.stringify({
      MODE: 'test',
      DEV: false,
      PROD: true,
      VITE_SUPABASE_URL: '',
      VITE_SUPABASE_ANON_KEY: '',
      VITE_APP_VERSION: 'test',
    }),
  },
  logLevel: 'info',
})

await import(pathToFileURL(outfile).href)
