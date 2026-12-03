/**
 * 图片优化：为场景图与人物素材生成 WebP 变体与响应式尺寸。
 *
 * 目标（对应第九阶段要求）：
 * - 优先 WebP（AVIF 在当前 sharp 构建中不可用，因此以 WebP + 原图回退实现）；
 * - 按实际显示尺寸提供响应式图片，移动端不再下载超大原图；
 * - 人物素材保留透明通道（WebP 支持 alpha）。
 *
 * 输出目录：
 * - public/media/scenes/<name>.webp        全尺寸 WebP
 * - public/media/scenes/<name>-900.webp    中等宽度（移动端）
 * - public/media/scenes/<name>-600.webp    小宽度
 * - public/media/companions/<...>.webp     人物素材（保留透明）
 *
 * 原始文件保留在 public/scenes 与 public/companions，作为不支持 WebP 时的回退。
 */
import { readdir, mkdir, stat, writeFile } from 'node:fs/promises'
import { dirname, extname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..')
const publicDir = resolve(root, 'public')

const SCENE_OUT = resolve(publicDir, 'media/scenes')
const COMPANION_OUT = resolve(publicDir, 'media/companions')

/** 场景图的响应式宽度档位。 */
const SCENE_WIDTHS = [600, 900, 1600]

/** 遍历目录下的所有文件（递归）。 */
async function walk(dir) {
  const out = []
  let entries
  try {
    entries = await readdir(dir, { withFileTypes: true })
  } catch {
    return out
  }
  for (const entry of entries) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      out.push(...(await walk(full)))
    } else {
      out.push(full)
    }
  }
  return out
}

let beforeTotal = 0
let afterTotal = 0
let saved = 0

await mkdir(SCENE_OUT, { recursive: true })
await mkdir(COMPANION_OUT, { recursive: true })

// ---------------------------------------------------------------- 场景图片
const sceneFiles = (await walk(resolve(publicDir, 'scenes'))).filter(
  (file) => ['.jpg', '.jpeg', '.png'].includes(extname(file).toLowerCase()),
)

for (const file of sceneFiles) {
  const base = file.split('/').pop().replace(/\.[^.]+$/, '')
  const meta = await sharp(file).metadata()
  const originalSize = (await stat(file)).size
  beforeTotal += originalSize

  // 全尺寸 WebP（不放大超过原图宽度）
  const fullWidth = meta.width ?? 1600
  await sharp(file)
    .resize({ width: fullWidth, withoutEnlargement: true })
    .webp({ quality: 78, effort: 5 })
    .toFile(resolve(SCENE_OUT, `${base}.webp`))

  // 响应式档位
  for (const width of SCENE_WIDTHS) {
    if (width >= fullWidth) continue
    await sharp(file)
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 76, effort: 5 })
      .toFile(resolve(SCENE_OUT, `${base}-${width}.webp`))
  }

  const outFiles = [
    resolve(SCENE_OUT, `${base}.webp`),
    ...SCENE_WIDTHS.filter((w) => w < fullWidth).map((w) => resolve(SCENE_OUT, `${base}-${w}.webp`)),
  ]
  const outSize = (
    await Promise.all(outFiles.map(async (f) => (await stat(f)).size))
  ).reduce((a, b) => a + b, 0)
  afterTotal += outSize
  saved += originalSize - outSize / outFiles.length
  console.log(
    `SCENE ${relative(publicDir, file)}  ${(originalSize / 1024).toFixed(0)}KB → ${(
      outSize / outFiles.length / 1024
    ).toFixed(0)}KB/档（共 ${outFiles.length} 档）`,
  )
}

// ---------------------------------------------------------------- 人物素材
const companionFiles = (await walk(resolve(publicDir, 'companions'))).filter(
  (file) => extname(file).toLowerCase() === '.png',
)

for (const file of companionFiles) {
  const rel = relative(resolve(publicDir, 'companions'), file)
  const outFile = resolve(COMPANION_OUT, rel.replace(/\.png$/, '.webp'))
  await mkdir(dirname(outFile), { recursive: true })

  const originalSize = (await stat(file)).size
  beforeTotal += originalSize

  await sharp(file)
    .webp({ quality: 82, effort: 5, alphaQuality: 90 })
    .toFile(outFile)

  const outSize = (await stat(outFile)).size
  afterTotal += outSize
  console.log(
    `COMPANION ${relative(publicDir, file)}  ${(originalSize / 1024).toFixed(0)}KB → ${(
      outSize / 1024
    ).toFixed(0)}KB`,
  )
}

console.log(
  `\n合计：原始 ${(beforeTotal / 1024).toFixed(0)}KB → 变体 ${(afterTotal / 1024).toFixed(0)}KB`,
)
console.log('（变体为多档总量，实际按浏览器选中的那一档加载）')

// ---------------------------------------------------------------- 变体清单
/**
 * 生成 TypeScript 清单，让运行时代码知道每个源文件实际存在哪些宽度档位，
 * 避免拼出不存在的 URL 导致 404。
 */
const variantMap = {}
for (const file of sceneFiles) {
  const base = file.split('/').pop().replace(/\.[^.]+$/, '')
  const rel = '/' + relative(publicDir, file).split(/[\\/]/).join('/')
  const meta = await sharp(file).metadata()
  const fullWidth = meta.width ?? 1600
  const widths = SCENE_WIDTHS.filter((width) => width < fullWidth)
  variantMap[rel] = {
    webp: `/media/scenes/${base}.webp`,
    widths,
    fullWidth,
    fullHeight: meta.height ?? 0,
  }
}

const ts = `/**
 * 本文件由 scripts/optimize-images.mjs 自动生成，请勿手工编辑。
 *
 * 记录每个场景原图对应的 WebP 变体与可用宽度档位，
 * 供运行时拼接 srcset，避免请求不存在的文件。
 */

/** 场景原图 → WebP 变体信息 */
export interface SceneVariant {
  /** 全尺寸 WebP 地址 */
  webp: string
  /** 可用的响应式宽度档位 */
  widths: number[]
  /** 原图宽度 */
  fullWidth: number
  /** 原图高度 */
  fullHeight: number
}

export const sceneVariants: Record<string, SceneVariant> = ${JSON.stringify(variantMap, null, 2)}
`

const outFile = resolve(root, 'src/generated/mediaVariants.ts')
await mkdir(dirname(outFile), { recursive: true })
await writeFile(outFile, ts, 'utf8')
console.log(`清单已生成：${relative(root, outFile)}（${Object.keys(variantMap).length} 个场景）`)
