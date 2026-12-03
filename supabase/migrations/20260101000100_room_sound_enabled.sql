-- =============================================================================
-- 增量迁移：room_configs 新增 sound_enabled 列
--
-- 背景：自习室的「场景声音」开关原先只存在于组件内存状态，
--      刷新页面后即丢失，界面却提示「已写入 IndexedDB」。
--      现在把它落到 room_configs 表，随房间配置一起同步。
--
-- 兼容性说明（向前兼容，不破坏既有数据）：
-- - 只新增一列，不删除、不重命名、不修改任何既有列。
-- - 使用 `add column if not exists`，重复执行不会报错。
-- - 默认值 true，与旧客户端的默认行为（视频默认有声）保持一致，
--   因此回滚前端到旧版本时该列被忽略即可，不会有读写冲突。
-- - 该列不参与任何唯一约束与 RLS 策略，无需额外的策略变更。
-- =============================================================================

alter table public.room_configs
  add column if not exists sound_enabled boolean not null default true;

comment on column public.room_configs.sound_enabled is
  '场景视频是否出声；缺省为 true，与旧客户端默认行为一致';
