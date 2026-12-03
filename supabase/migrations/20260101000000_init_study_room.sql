-- =============================================================================
-- STUDY ROOM V1.0 · 第八阶段：账号系统与云同步
-- Supabase / PostgreSQL 迁移脚本
--
-- 设计要点：
-- 1. 所有用户业务表都带 user_id，并默认引用 auth.users(id)，级联删除。
-- 2. 每张表都启用 RLS，并为 SELECT / INSERT / UPDATE / DELETE 分别建立策略。
--    UPDATE 策略同时包含 USING（读旧行）与 WITH CHECK（写新行），
--    因此用户无法把行改成别人的 user_id。
-- 3. id 是「云端主键」，由客户端用 uuidv5(user_id + 表名 + 稳定业务键) 派生，
--    因此同一账号、同一业务记录在任何设备上都得到同一个 id —— 天然幂等。
--    local_id 保存客户端侧的原始稳定 ID，用于回写本地 IndexedDB。
-- 4. client_updated_at / client_created_at 使用 epoch 毫秒整数，
--    与本地 IndexedDB 的 updatedAt / createdAt 完全同源，
--    冲突解决时直接比较，避免时区与精度问题。
-- 5. 时间戳字段（started_at 等）使用 timestamptz 表达真实时刻。
-- 6. JSONB 只用于适合弹性扩展的配置数据：
--    room_configs.companion_config、user_companions.configuration、
--    guard_settings.settings、user_preferences.preferences。
--    业务字段（标题、时长、状态等）一律用独立列，不塞进 JSON。
-- =============================================================================

-- ---------------------------------------------------------------- 资料表
create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  avatar_url   text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

comment on table public.profiles is '用户资料；id 与 auth.users.id 一一对应';

-- ---------------------------------------------------------------- 学习记录
create table if not exists public.study_sessions (
  id                uuid primary key,
  local_id          text        not null,
  user_id           uuid        not null references auth.users (id) on delete cascade,
  -- 房间与任务用的是客户端本地主键，客户端侧不保证一定是 UUID，
  -- 因此这里用 text，避免个别脏数据导致整张表上传失败。
  room_id           text,
  scene_id          text,
  task_id           text,
  started_at        timestamptz not null,
  ended_at          timestamptz,
  duration_seconds  integer     not null default 0,
  focus_seconds     integer     not null default 0,
  break_seconds     integer     not null default 0,
  session_type      text        not null default 'focus',
  status            text        not null default 'active',
  note              text        not null default '',
  client_created_at bigint      not null default 0,
  client_updated_at bigint      not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint study_sessions_user_local_key unique (user_id, local_id)
);

comment on table public.study_sessions is '一次专注或休息记录；已结束的历史记录原则上不覆盖';

-- ---------------------------------------------------------------- 学习任务
create table if not exists public.study_tasks (
  id                uuid primary key,
  local_id          text        not null,
  user_id           uuid        not null references auth.users (id) on delete cascade,
  title             text        not null,
  description       text        not null default '',
  note              text        not null default '',
  priority          text        not null default 'medium',
  status            text        not null default 'todo',
  estimated_minutes integer     not null default 25,
  scene_id          text,
  due_at            timestamptz,
  completed_at      timestamptz,
  completed         boolean     not null default false,
  client_created_at bigint      not null default 0,
  client_updated_at bigint      not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint study_tasks_user_local_key unique (user_id, local_id)
);

-- ---------------------------------------------------------------- 场景收藏
create table if not exists public.scene_favorites (
  id                uuid primary key,
  user_id           uuid        not null references auth.users (id) on delete cascade,
  scene_id          text        not null,
  client_created_at bigint      not null default 0,
  client_updated_at bigint      not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  -- 同一账号对同一场景只能收藏一次
  constraint scene_favorites_user_scene_key unique (user_id, scene_id)
);

-- ---------------------------------------------------------------- 自习室配置
create table if not exists public.room_configs (
  id                uuid primary key,
  local_id          text        not null,
  user_id           uuid        not null references auth.users (id) on delete cascade,
  name              text        not null default '',
  scene_id          text,
  ambience_id       text,
  music_id          text,
  perspective       text        not null default 'first',
  media_mode        text        not null default 'image',
  companion_config  jsonb       not null default '[]'::jsonb,
  focus_minutes     integer     not null default 25,
  break_minutes     integer     not null default 5,
  is_private        boolean     not null default true,
  client_created_at bigint      not null default 0,
  client_updated_at bigint      not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint room_configs_user_local_key unique (user_id, local_id)
);

-- ---------------------------------------------------------------- 陪伴人物配置
create table if not exists public.user_companions (
  id                uuid primary key,
  local_id          text        not null,
  user_id           uuid        not null references auth.users (id) on delete cascade,
  companion_id      text        not null,
  room_id           text,
  configuration     jsonb       not null default '{}'::jsonb,
  client_created_at bigint      not null default 0,
  client_updated_at bigint      not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint user_companions_user_local_key unique (user_id, local_id)
);

-- ---------------------------------------------------------------- 监督官设置
create table if not exists public.guard_settings (
  id                uuid primary key,
  user_id           uuid        not null unique references auth.users (id) on delete cascade,
  settings          jsonb       not null default '{}'::jsonb,
  client_updated_at bigint      not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

comment on table public.guard_settings is '监督官设置；每个账号一条。事件流水只保存在本地，不上传。';

-- ---------------------------------------------------------------- 用户偏好
create table if not exists public.user_preferences (
  id                uuid primary key,
  user_id           uuid        not null unique references auth.users (id) on delete cascade,
  preferences       jsonb       not null default '{}'::jsonb,
  client_updated_at bigint      not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- ---------------------------------------------------------------- 索引
create index if not exists study_sessions_user_idx on public.study_sessions (user_id, client_updated_at desc);
create index if not exists study_tasks_user_idx on public.study_tasks (user_id, client_updated_at desc);
create index if not exists scene_favorites_user_idx on public.scene_favorites (user_id);
create index if not exists room_configs_user_idx on public.room_configs (user_id, client_updated_at desc);
create index if not exists user_companions_user_idx on public.user_companions (user_id, client_updated_at desc);

-- =============================================================================
-- Row Level Security
-- 每个策略都基于 auth.uid()，前端过滤不作为安全边界。
-- =============================================================================

alter table public.profiles        enable row level security;
alter table public.study_sessions  enable row level security;
alter table public.study_tasks     enable row level security;
alter table public.scene_favorites enable row level security;
alter table public.room_configs    enable row level security;
alter table public.user_companions enable row level security;
alter table public.guard_settings  enable row level security;
alter table public.user_preferences enable row level security;

-- 强制 RLS 对表所有者同样生效，避免用 Service Role 之外的途径绕过。
alter table public.profiles        force row level security;
alter table public.study_sessions  force row level security;
alter table public.study_tasks     force row level security;
alter table public.scene_favorites force row level security;
alter table public.room_configs    force row level security;
alter table public.user_companions force row level security;
alter table public.guard_settings  force row level security;
alter table public.user_preferences force row level security;

-- ---------------------------------------------------------------- profiles
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own" on public.profiles
  for delete to authenticated
  using (auth.uid() = id);

-- ---------------------------------------------------------------- study_sessions
drop policy if exists "study_sessions_select_own" on public.study_sessions;
create policy "study_sessions_select_own" on public.study_sessions
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "study_sessions_insert_own" on public.study_sessions;
create policy "study_sessions_insert_own" on public.study_sessions
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "study_sessions_update_own" on public.study_sessions;
create policy "study_sessions_update_own" on public.study_sessions
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "study_sessions_delete_own" on public.study_sessions;
create policy "study_sessions_delete_own" on public.study_sessions
  for delete to authenticated
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------- study_tasks
drop policy if exists "study_tasks_select_own" on public.study_tasks;
create policy "study_tasks_select_own" on public.study_tasks
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "study_tasks_insert_own" on public.study_tasks;
create policy "study_tasks_insert_own" on public.study_tasks
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "study_tasks_update_own" on public.study_tasks;
create policy "study_tasks_update_own" on public.study_tasks
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "study_tasks_delete_own" on public.study_tasks;
create policy "study_tasks_delete_own" on public.study_tasks
  for delete to authenticated
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------- scene_favorites
drop policy if exists "scene_favorites_select_own" on public.scene_favorites;
create policy "scene_favorites_select_own" on public.scene_favorites
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "scene_favorites_insert_own" on public.scene_favorites;
create policy "scene_favorites_insert_own" on public.scene_favorites
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "scene_favorites_update_own" on public.scene_favorites;
create policy "scene_favorites_update_own" on public.scene_favorites
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "scene_favorites_delete_own" on public.scene_favorites;
create policy "scene_favorites_delete_own" on public.scene_favorites
  for delete to authenticated
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------- room_configs
drop policy if exists "room_configs_select_own" on public.room_configs;
create policy "room_configs_select_own" on public.room_configs
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "room_configs_insert_own" on public.room_configs;
create policy "room_configs_insert_own" on public.room_configs
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "room_configs_update_own" on public.room_configs;
create policy "room_configs_update_own" on public.room_configs
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "room_configs_delete_own" on public.room_configs;
create policy "room_configs_delete_own" on public.room_configs
  for delete to authenticated
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------- user_companions
drop policy if exists "user_companions_select_own" on public.user_companions;
create policy "user_companions_select_own" on public.user_companions
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "user_companions_insert_own" on public.user_companions;
create policy "user_companions_insert_own" on public.user_companions
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "user_companions_update_own" on public.user_companions;
create policy "user_companions_update_own" on public.user_companions
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "user_companions_delete_own" on public.user_companions;
create policy "user_companions_delete_own" on public.user_companions
  for delete to authenticated
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------- guard_settings
drop policy if exists "guard_settings_select_own" on public.guard_settings;
create policy "guard_settings_select_own" on public.guard_settings
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "guard_settings_insert_own" on public.guard_settings;
create policy "guard_settings_insert_own" on public.guard_settings
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "guard_settings_update_own" on public.guard_settings;
create policy "guard_settings_update_own" on public.guard_settings
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "guard_settings_delete_own" on public.guard_settings;
create policy "guard_settings_delete_own" on public.guard_settings
  for delete to authenticated
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------- user_preferences
drop policy if exists "user_preferences_select_own" on public.user_preferences;
create policy "user_preferences_select_own" on public.user_preferences
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "user_preferences_insert_own" on public.user_preferences;
create policy "user_preferences_insert_own" on public.user_preferences
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "user_preferences_update_own" on public.user_preferences;
create policy "user_preferences_update_own" on public.user_preferences
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "user_preferences_delete_own" on public.user_preferences;
create policy "user_preferences_delete_own" on public.user_preferences
  for delete to authenticated
  using (auth.uid() = user_id);

-- =============================================================================
-- 触发器：注册后自动创建资料行
-- =============================================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
