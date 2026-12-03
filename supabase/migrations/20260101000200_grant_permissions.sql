-- =============================================================================
-- 增量迁移：补齐 anon / authenticated 角色的表级权限
--
-- 背景：新版 Supabase 项目默认不再把 public schema 下新建表的
-- SELECT/INSERT/UPDATE/DELETE 权限自动授予 anon / authenticated 角色。
-- 只建表 + 开 RLS 是不够的：RLS 负责「行级过滤」，GRANT 负责「表级准入」，
-- 两者缺一不可。没有 GRANT 时匿名与登录用户都会收到 42501 permission denied。
--
-- 注意：sync_queue / account_links / sync_state / sync_conflicts
-- 是纯本地 IndexedDB 表，云端不存在，因此**不能**写进 GRANT 列表 ——
-- 否则整段 DO 块会因其中一张表不存在而整体回滚，导致所有表都拿不到权限。
--
-- 安全性：这里只授予表级 CRUD 权限，行级隔离完全由 RLS 策略裁决。
-- =============================================================================

grant select, insert, update, delete on public.profiles to anon, authenticated;
grant select, insert, update, delete on public.study_sessions to anon, authenticated;
grant select, insert, update, delete on public.study_tasks to anon, authenticated;
grant select, insert, update, delete on public.scene_favorites to anon, authenticated;
grant select, insert, update, delete on public.room_configs to anon, authenticated;
grant select, insert, update, delete on public.user_companions to anon, authenticated;
grant select, insert, update, delete on public.guard_settings to anon, authenticated;
grant select, insert, update, delete on public.user_preferences to anon, authenticated;

grant usage on schema public to anon, authenticated;
