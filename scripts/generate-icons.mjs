/**
 * 生成 PWA 应用图标。
 *
 * 输出：
 * - public/icons/pwa/icon-192.png / icon-512.png：普通图标
 * - public/icons/pwa/icon-192-maskable.png / icon-512-maskable.png：可遮罩图标
 * - public/icons/pwa/apple-touch-icon-180.png：iOS 主屏图标（必须不透明）
 * - public/icons/pwa/favicon-32.png：favicon 兜底
 * - public/icons/pwa/splash-*.png：iOS 启动画面背景（可选）
 *
 * 说明：
 * - 可遮罩（maskable）图标会把内容缩到中心 80% 安全区内，
 *   避免系统裁切成圆形/圆角方形时切掉主体。
 * - iOS 的 apple-touch-icon 不支持透明通道，因此单独用不透明底色生成。
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..')
const outDir = resolve(root, 'public/icons/pwa')

const SOURCE = resolve(here, 'app-icon.svg')

/** 读取源 SVG。 */
async function readSource() {
  const { readFile } = await import('node:fs/promises')
  return readFile(SOURCE)
}

const svgBuffer = await readSource()

/**
 * 生成一个尺寸的 PNG。
 * @param {number} size 边长
 * @param {number} inset 内容内缩比例（0 = 满幅，0.12 = 内容缩到 76%）
 * @param {string} background 背景色（null 表示透明）
 */
async function render(size, inset, background) {
  const inner = Math.round(size * (1 - inset))
  const offset = Math.round((size - inner) / 2)

  let image = sharp(svgBuffer).resize(inner, inner)

  if (background) {
    image = sharp({
      create: {
        width: size,
        height: size,
        channels: 4,
        background,
      },
    }).composite([{ input: await image.png().toBuffer(), top: offset, left: offset }])
  } else {
    image = image.extend({
      top: offset,
      bottom: offset,
      left: offset,
      right: offset,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
  }

  return image.png({ compressionLevel: 9 }).toBuffer()
}

await mkdir(outDir, { recursive: true })

const targets = [
  { file: 'icon-192.png', size: 192, inset: 0, background: null },
  { file: 'icon-512.png', size: 512, inset: 0, background: null },
  // maskable：内容缩到 76%，落在中心 80% 安全区内
  { file: 'icon-192-maskable.png', size: 192, inset: 0.24, background: '#f7f6f2' },
  { file: 'icon-512-maskable.png', size: 512, inset: 0.24, background: '#f7f6f2' },
  // iOS 主屏图标：必须不透明
  { file: 'apple-touch-icon-180.png', size: 180, inset: 0, background: '#f7f6f2' },
  { file: 'favicon-32.png', size: 32, inset: 0, background: null },
  { file: 'favicon-16.png', size: 16, inset: 0, background: null },
]

for (const target of targets) {
  const buffer = await render(target.size, target.inset, target.background)
  await writeFile(resolve(outDir, target.file), buffer)
  console.log(`ICON ${target.file} (${target.size}x${target.size})`)
}

// ---------------------------------------------------------------- 启动画面
// iOS 启动画面：一张纯纸色底图，图标居中，由 CSS 变量控制位置。
const splashSizes = [
  { w: 1290, h: 2796, name: 'splash-1290x2796.png' },
  { w: 1179, h: 2556, name: 'splash-1179x2556.png' },
  { w: 1284, h: 2778, name: 'splash-1284x2778.png' },
  { w: 1170, h: 2532, name: 'splash-1170x2532.png' },
  { w: 1125, h: 2436, name: 'splash-1125x2436.png' },
  { w: 828, h: 1792, name: 'splash-828x1792.png' },
]

const iconBuffer = await render(220, 0, null)

for (const splash of splashSizes) {
  const iconSize = Math.round(Math.min(splash.w, splash.h) * 0.22)
  const scaledIcon = await sharp(iconBuffer).resize(iconSize, iconSize).png().toBuffer()
  const buffer = await sharp({
    create: {
      width: splash.w,
      height: splash.h,
      channels: 4,
      background: '#f7f6f2',
    },
  })
    .composite([
      {
        input: scaledIcon,
        top: Math.round((splash.h - iconSize) / 2),
        left: Math.round((splash.w - iconSize) / 2),
      },
    ])
    .png({ compressionLevel: 9 })
    .toBuffer()
  await writeFile(resolve(outDir, splash.name), buffer)
  console.log(`SPLASH ${splash.name} (${splash.w}x${splash.h})`)
}

console.log('图标生成完成')
