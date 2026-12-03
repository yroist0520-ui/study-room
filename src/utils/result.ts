/** 统一的结果类型，避免各处混用 throw 与布尔返回值。 */
export type Result<T, E = Error> = { ok: true; value: T } | { ok: false; error: E }

export function ok<T>(value: T): Result<T, never> {
  return { ok: true, value }
}

export function err<E>(error: E): Result<never, E> {
  return { ok: false, error }
}

export function toErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  if (typeof error === 'string') return error
  return '未知错误'
}

/** 把可能抛异常的异步操作转换为 Result，供 Store 与页面统一处理错误。 */
export async function runSafely<T>(operation: () => Promise<T>): Promise<Result<T>> {
  try {
    return ok(await operation())
  } catch (error) {
    return err(error instanceof Error ? error : new Error(toErrorMessage(error)))
  }
}
