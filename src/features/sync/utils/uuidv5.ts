/**
 * 确定性 UUID v5（SHA-1 命名空间版）纯 JS 实现。
 *
 * 为什么需要它：云端表的 `id` 必须由「账号 + 本地稳定业务键」派生，
 * 这样同一条记录在任何设备、任何时刻上传都得到同一个云端 id，
 * 重复同步天然幂等，也不会产生重复数据。
 *
 * 这里不用 crypto.subtle（它是异步的），改用标准 SHA-1 展开实现，
 * 纯函数、无依赖、可在 Worker 与主线程一致运行。
 */

/** 固定的命名空间 UUID，取自 RFC 4122 Appendix C 的 DNS 命名空间。 */
const NAMESPACE_UUID = '6ba7b810-9dad-11d1-80b4-00c04fd430c8'

function parseUuid(uuid: string): number[] {
  const hex = uuid.replace(/-/g, '')
  const bytes: number[] = []
  for (let i = 0; i < 16; i += 1) {
    bytes.push(parseInt(hex.slice(i * 2, i * 2 + 2), 16))
  }
  return bytes
}

function formatUuid(bytes: number[]): string {
  const hex = bytes.map((b) => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

/** 标准 SHA-1 展开，返回 20 字节摘要。 */
function sha1(message: number[]): number[] {
  const ml = message.length
  const withPadding = (((ml + 8) >> 6) + 1) << 6
  const padded = new Uint8Array(withPadding)
  for (let i = 0; i < ml; i += 1) padded[i] = message[i]!
  padded[ml] = 0x80
  // 写入 64 位长度（高 32 位为 0，因为输入远小于 2^32 字节）
  const view = new DataView(padded.buffer)
  view.setUint32(withPadding - 4, ml * 8, false)

  let h0 = 0x67452301
  let h1 = 0xefcdab89
  let h2 = 0x98badcfe
  let h3 = 0x10325476
  let h4 = 0xc3d2e1f0

  const w = new Uint32Array(80)

  for (let block = 0; block < withPadding; block += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(block + i * 4, false)
    }
    for (let i = 16; i < 80; i += 1) {
      // SHA-1 的消息扩展是 w[i-16]（注意：不是 SHA-256 的 w[i-24]）。
      const value = w[i - 3]! ^ w[i - 8]! ^ w[i - 14]! ^ w[i - 16]!
      w[i] = (value << 1) | (value >>> 31)
    }

    let a = h0
    let b = h1
    let c = h2
    let d = h3
    let e = h4

    for (let i = 0; i < 80; i += 1) {
      let f: number
      let k: number
      if (i < 20) {
        f = (b & c) | (~b & d)
        k = 0x5a827999
      } else if (i < 40) {
        f = b ^ c ^ d
        k = 0x6ed9eba1
      } else if (i < 60) {
        f = (b & c) | (b & d) | (c & d)
        k = 0x8f1bbcdc
      } else {
        f = b ^ c ^ d
        k = 0xca62c1d6
      }
      const temp = (((a << 5) | (a >>> 27)) + f + e + k + w[i]!) >>> 0
      e = d
      d = c
      c = (b << 30) | (b >>> 2)
      b = a
      a = temp
    }

    h0 = (h0 + a) >>> 0
    h1 = (h1 + b) >>> 0
    h2 = (h2 + c) >>> 0
    h3 = (h3 + d) >>> 0
    h4 = (h4 + e) >>> 0
  }

  const digest: number[] = []
  const parts = [h0, h1, h2, h3, h4]
  for (const part of parts) {
    digest.push((part >>> 24) & 0xff, (part >>> 16) & 0xff, (part >>> 8) & 0xff, part & 0xff)
  }
  return digest
}

/** 把字符串按 UTF-8 编码为字节数组。 */
function toUtf8Bytes(text: string): number[] {
  if (typeof TextEncoder !== 'undefined') {
    return Array.from(new TextEncoder().encode(text))
  }
  // 老环境兜底：按码点手工编码
  const bytes: number[] = []
  for (const char of text) {
    const code = char.codePointAt(0)!
    if (code < 0x80) bytes.push(code)
    else if (code < 0x800) bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f))
    else if (code < 0x10000) {
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f))
    } else {
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      )
    }
  }
  return bytes
}

/**
 * 计算命名空间 UUID v5。
 * 相同 namespace + name 永远得到相同结果，这是幂等同步的基石。
 */
export function uuidv5(name: string, namespace: string = NAMESPACE_UUID): string {
  const namespaceBytes = parseUuid(namespace)
  const nameBytes = toUtf8Bytes(name)
  const message = [...namespaceBytes, ...nameBytes]
  const digest = sha1(message)

  const bytes = digest.slice(0, 16)
  // 版本号 5，variant 位 10xx
  bytes[6] = (bytes[6]! & 0x0f) | 0x50
  bytes[8] = (bytes[8]! & 0x3f) | 0x80
  return formatUuid(bytes)
}

/**
 * 生成云端记录主键。
 * key 必须是跨设备稳定的业务键（例如本地记录的 id 或 `guestId::sceneId`）。
 */
export function cloudRecordId(userId: string, table: string, key: string): string {
  return uuidv5(`${table}:${key}`, userId)
}
