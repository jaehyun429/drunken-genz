-- 012: 활동 담기 (POL-28, 기능명세서 19장 ACT-01·ACT-01a) + 알림 종류 activity_new (재현, 12/28). 여러 번 돌려도 됨.
-- 000_soyun_record.sql (official_activity), 010_soyun_report.sql (알림 종류) 뒤에.
-- TODO(기획): 담을 수 있는 개수, 알림 문구·시각은 12/28 임시값 (constants.ACTIVITY_SAVE_MAX, notifications/text.py)

create table if not exists saved_activity (
  user_id     uuid not null references auth.users(id) on delete cascade,
  activity_id uuid not null references official_activity(id) on delete cascade,
  notify      boolean not null default false,   -- ACT-01a '새 경험이 생기면 알려드릴까요?' 좋아요
  notified_at timestamptz,                      -- 마지막으로 알린 시각. 이 뒤에 공개된 카드만 다시 알린다
  created_at  timestamptz not null default now(),
  primary key (user_id, activity_id)
);
create index if not exists saved_activity_activity_idx on saved_activity (activity_id) where notify;

-- 앱은 내 것 읽기만 (보관소 '담은 활동'). 쓰기는 서버 (PUT·DELETE /activities/{id}/save): 개수 제한이 붙어서
alter table saved_activity enable row level security;
revoke all on saved_activity from anon, authenticated;
grant select on saved_activity to authenticated;
drop policy if exists saved_activity_select_own on saved_activity;
create policy saved_activity_select_own on saved_activity for select to authenticated using (user_id = auth.uid());

-- 알림 종류에 activity_new (담아 둔 활동에 새 공개 경험). 분류는 추천 경험(recommend)
alter table notification drop constraint if exists notification_type_check;
alter table notification add constraint notification_type_check check (type in (
  'new_question', 'answer', 'helpful', 'saved', 'related_found', 'reminder',
  'draft', 'verification', 'coffeechat_request', 'coffeechat_result',
  'report_received', 'report_deleted', 'content_deleted', 'report_restored', 'write_restricted', 'restriction_lifted',
  'activity_new'          -- 활동을 담은 사람: 그 활동에 새 경험 (payload.activity_id, activity_name)
));
