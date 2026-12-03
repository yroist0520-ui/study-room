import type { SupabaseClient } from '@supabase/supabase-js'
import { getSupabaseClient } from '@/features/auth/services/supabaseClient'
import type { SyncTable } from '../types'
import type { CloudRow } from './mappers'

/**
 * 云端读写适配器。
 *
 * 只使用 anon key，权限完全交给数据库 RLS 策略裁决；
 * 前端不做任何「只显示自己的数据」的过滤，那不是安全边界。
 */

export interface CloudAdapter {
  readonly name: string
  isAvailable(): boolean
  /** 拉取指定表的全部记录。RLS 会自动过滤掉其他用户的数据。 */
  pull(table: SyncTable): Promise<CloudRow[]>
  /** 按主键批量写入。相同主键会覆盖，因此重复调用是幂等的。 */
  upsert(table: SyncTable, rows: CloudRow[]): Promise<void>
  /** 按主键批量删除。 */
  remove(table: SyncTable, ids: string[]): Promise<void>
  /** 删除指定用户在该表下的全部记录（用于账号退出前可选的清理，不默认调用）。 */
  removeAllForUser(table: SyncTable, userId: string): Promise<void>
}

/** Supabase 实现。 */
export class SupabaseCloudAdapter implements CloudAdapter {
  readonly name = 'supabase'

  constructor(private readonly client: SupabaseClient) {}

  isAvailable(): boolean {
    return true
  }

  async pull(table: SyncTable): Promise<CloudRow[]> {
    const { data, error } = await this.client.from(table).select('*')
    if (error) throw new Error(error.message)
    return (data ?? []) as CloudRow[]
  }

  async upsert(table: SyncTable, rows: CloudRow[]): Promise<void> {
    if (rows.length === 0) return
    // onConflict 走主键，重复上传同一条记录不会产生第二行。
    const { error } = await this.client.from(table).upsert(rows, { onConflict: 'id' })
    if (error) throw new Error(error.message)
  }

  async remove(table: SyncTable, ids: string[]): Promise<void> {
    if (ids.length === 0) return
    const { error } = await this.client.from(table).delete().in('id', ids)
    if (error) throw new Error(error.message)
  }

  /**
   * 删除指定用户在该表下的全部记录。
   *
   * 必须按 user_id 精确过滤：`neq('user_id', '')` 会匹配到**所有**用户的行，
   * 等于清空整张表，那是一次破坏性操作，绝不能出现在这个方法里。
   */
  async removeAllForUser(table: SyncTable, userId: string): Promise<void> {
    if (!userId) return
    const { error } = await this.client.from(table).delete().eq('user_id', userId)
    if (error) throw new Error(error.message)
  }
}

/** 获取当前可用的适配器；未配置 Supabase 时返回 null。 */
export function getCloudAdapter(): CloudAdapter | null {
  const client = getSupabaseClient()
  if (!client) return null
  return new SupabaseCloudAdapter(client)
}
