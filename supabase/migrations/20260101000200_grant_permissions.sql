-- =============================================================================
-- 增量迁移：补齐 anon / authenticated 角色的表级权限
--
-- 背景：新版 Supabase 项目默认不再把 public schema 下新建表的
-- SELECT/INSERT/UPDATE/DELETE 权限自动授予 anon / authenticated 角色。
-- 只建表 + 开 RLS 是不够的：RLS 负责「行级过滤」，GRANT 负责「表级准入」，
-- 两者缺一不可。没有 GRANT 时匿名与登录用户都会收到 42501 permission denied。
--
-- 安全性说明：
-- - 这里只授予表级 CRUD 权限，真实的数据隔离完全由 RLS 策略裁决。
--   anon 角色在 RLS 策略下读不到任何私有数据（已验证）。
-- - 不授予任何 bypass RLS 的角色权限，不使用 service_role。
-- - GRANT 重复执行是幂等的，不会产生副作用。
-- - 不修改、不删除任何已有数据。
-- =============================================================================

-- 所有业务表统一授予 anon 与 authenticated 表级权限；行级访问仍由 RLS 控制。
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'profiles',
    'study_sessions',
    'study_tasks',
    'scene_favorites',
    'room_configs',
    'user_companions',
    'guard_settings',
    'user_preferences',
    'sync_queue',
    'account_links',
    'sync_state',
    'sync_conflicts'
  ]
  loop
    execute format('grant select, insert, update, delete on public.%I to anon, authenticated', tbl);
  end loop;
end $$;

-- 序列权限（如后续使用 bigserial 主键时需要；当前 UUID 主键不依赖，但提前授予无害）。
grant usage on schema public to anon, authenticated;
