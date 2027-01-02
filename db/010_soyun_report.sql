-- 신고·차단·글쓰기 제한 (소윤, 기능명세서 12/22 POL-16·QA-05·QA-05a·ADM-01·02, 알림 ⑦). 로컬 + Supabase. 009 뒤에 적용. 여러 번 돌려도 됨.
--   - 질문·작성자 답변을 신고 (사유 4개, '기타'만 80자). 신고한 사람 화면에서 바로 숨김 — 숨기기는 서버 목록 쿼리
--   - 차단(block, 000_soyun_record.sql)은 신고할 때 선택. 서버가 넣음
--   - 운영자 검토는 아래 admin_* 함수를 Supabase SQL Editor 에서 부른다 (대시보드는 나중, 12/27). 앱·서버 키로는 못 부름
--   - 삭제 = 인정된 신고 1회. 같은 글을 여러 명이 신고해도 1회. 3회면 7일 글쓰기 제한(새 질문·답변), 끝나면 0회부터
--   - 누가 신고했는지는 쓴 사람에게도 운영자 목록에도 안 보임 (reporter_id 는 알림 보낼 때만 씀)
-- 앱 접근 없음 (RLS on, 정책 없음).

create table if not exists report (
  id          uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  qa_id       uuid not null,                                   -- fk 아님: 글이 지워져도 같은 글의 신고끼리 묶어서 처리 (재현 리뷰 12/27)
  target      text not null check (target in ('question', 'answer')),
  writer_id   uuid not null references auth.users(id) on delete cascade,   -- 쓴 사람: 질문이면 질문자, 답변이면 카드 주인
  content     text not null,                                   -- 신고 당시 글 (QA-05a·운영 검토). 신고 뒤에 고쳐도 이 글로 판단
  reason      text not null,
  note        text,
  status      text not null default 'pending' check (status in ('pending', 'deleted', 'restored')),
  resolved_at timestamptz,
  resolved_by text,                                            -- 처리한 운영자 이름 (ADM: 담당자·시각·사유)
  created_at  timestamptz not null default now()
);
alter table report add column if not exists resolved_reason text;
-- 12/27 첫 판은 qa_id 가 fk(on delete set null)였다 → 질문자가 먼저 지우면 qa_id 가 null 이 돼 운영자 처리가 어긋남
alter table report drop constraint if exists report_qa_id_fkey;   -- 삭제 사유 (운영자가 4개 중 고름, QA-05a 에 보임)
alter table report drop constraint if exists report_reason;
alter table report add constraint report_reason check (reason in ('부적절하거나 불쾌한 내용', '연락처·개인정보 요구', '홍보·광고', '기타'));
alter table report drop constraint if exists report_note;
alter table report add constraint report_note check (
  (reason = '기타' and note is not null and char_length(btrim(note)) between 1 and 80) or (reason <> '기타' and note is null));
create unique index if not exists report_once on report (reporter_id, qa_id, target);   -- 같은 글 다시 신고 → 그대로
create index if not exists report_queue_idx on report (status, created_at);
create index if not exists report_qa_idx on report (qa_id, target) where status = 'pending';

-- 인정된 신고 수와 글쓰기 제한. 행이 없으면 0회·제한 없음
create table if not exists write_restriction (
  user_id          uuid primary key references auth.users(id) on delete cascade,
  strikes          int not null default 0 check (strikes >= 0),
  restricted_until timestamptz,
  lifted_by        text,                                       -- 운영자가 해제했으면 이름 (ADM-02)
  lifted_at        timestamptz,
  updated_at       timestamptz not null default now()
);

alter table report enable row level security;
alter table write_restriction enable row level security;
revoke all on report, write_restriction from anon, authenticated;

-- ---------- 알림 종류 (재현 notification, 001). 분류 ⑦ 신고·이용 제한 — 푸시만 끌 수 있고 알림함엔 늘 남음 ----------
-- 이미 신고 종류가 들어 있으면 건드리지 않음: 뒤의 파일(012 activity_new 등)이 목록을 더 늘렸을 수 있어서 (1/2)
do $$ begin
  if coalesce(pg_get_constraintdef((select oid from pg_constraint where conname = 'notification_type_check'
                                    and conrelid = 'notification'::regclass)), '') not like '%report_received%' then
    alter table notification drop constraint if exists notification_type_check;
    alter table notification add constraint notification_type_check check (type in (
      'new_question', 'answer', 'helpful', 'saved', 'related_found', 'reminder',
      'draft', 'verification', 'coffeechat_request', 'coffeechat_result',
      'report_received',      -- 신고한 사람: 접수
      'report_deleted',       -- 신고한 사람: 그 글 삭제
      'content_deleted',      -- 쓴 사람: 내 글 삭제 (payload.report_id → QA-05a)
      'report_restored',      -- 신고한 사람: 문제없어 다시 보임
      'write_restricted',     -- 쓴 사람: 글쓰기 제한 (payload.until)
      'restriction_lifted'    -- 쓴 사람: 제한 해제
    ));
  end if;
end $$;

-- ---------- 운영자 (ADM-01·02). SQL Editor 에서만 ----------
-- 검토할 신고. 신고된 글과 그 카드의 공개본 활동명만 (운영자도 원본·나만 보기는 못 봄). 신고한 사람은 안 보임
drop view if exists admin_report_queue;   -- 칸을 바꾸면 replace 가 안 돼서
create view admin_report_queue as
select r.id as report_id, r.created_at, r.target, r.reason, r.note, r.content, r.qa_id,
       q.id is not null as qa_exists,                             -- false 면 쓴 사람이 이미 지운 글
       p.published_snapshot->>'activity_name' as activity_name,
       (select count(*) from report x where x.qa_id = r.qa_id and x.target = r.target and x.status = 'pending') as same_reports
from report r
left join qa q on q.id = r.qa_id
left join experience_public p on p.experience_id = q.experience_id
where r.status = 'pending'
order by r.created_at;
revoke all on admin_report_queue from public, anon, authenticated;

-- 삭제: 같은 글의 검토 중 신고를 다 닫고, 글을 지우고, 쓴 사람에게 1회. 3회면 7일 제한. p_reason = 삭제 사유(신고 사유 4개 중)
create or replace function admin_delete_report(p_report uuid, p_reason text, p_by text) returns text
language plpgsql security definer set search_path = public as $$
declare r report; n int; until timestamptz; u uuid; gone boolean;
begin
  if p_reason not in ('부적절하거나 불쾌한 내용', '연락처·개인정보 요구', '홍보·광고', '기타') then
    raise exception '삭제 사유는 신고 사유 4개 중 하나: %', p_reason;
  end if;
  select * into r from report where id = p_report;
  if r.id is null or r.status <> 'pending' then
    raise exception '검토 중인 신고가 아님: %', p_report;
  end if;
  gone := not exists (select 1 from qa where id = r.qa_id);
  -- 같은 글의 신고 전부 (여러 명이 신고해도 1회). 쓴 사람이 먼저 지웠어도 닫고 알림
  for u in
    update report set status = 'deleted', resolved_at = now(), resolved_by = p_by, resolved_reason = p_reason
    where qa_id = r.qa_id and target = r.target and status = 'pending' returning reporter_id
  loop
    perform notification_add(u, 'report_deleted', jsonb_build_object('report_id', p_report));
  end loop;
  if r.target = 'question' then
    delete from qa where id = r.qa_id;                         -- 궁금해요·도움 이유는 cascade. 이미 없으면 그대로
  elsif exists (select 1 from qa where id = r.qa_id and answer is not null and answered_at <= r.created_at) then
    -- 신고한 그 답변(고친 것 포함)만. 주인이 지우고 새로 쓴 답변은 answered_at 이 신고보다 뒤라 남김 (재현 리뷰 12/27)
    delete from helpful_reason where qa_id = r.qa_id;          -- 답변 삭제와 같게 (QA-04c)
    update qa set answer = null, answered_at = null, answer_edited_at = null, updated_at = now() where id = r.qa_id;
  end if;
  -- 쓴 사람: 1회 더함 (먼저 지웠어도 운영자가 인정한 신고라 셈). 지난 제한이 끝났으면 0회부터
  insert into write_restriction (user_id, strikes) values (r.writer_id, 0) on conflict (user_id) do nothing;
  update write_restriction
    set strikes = case when restricted_until is not null and restricted_until <= now() then 1 else strikes + 1 end,
        restricted_until = case when restricted_until is not null and restricted_until <= now() then null else restricted_until end,
        updated_at = now()
    where user_id = r.writer_id returning strikes into n;
  perform notification_add(r.writer_id, 'content_deleted', jsonb_build_object('report_id', p_report, 'reason', p_reason));
  if n >= 3 then
    until := now() + interval '7 days';
    update write_restriction set restricted_until = until, lifted_by = null, lifted_at = null where user_id = r.writer_id;
    perform notification_add(r.writer_id, 'write_restricted', jsonb_build_object('until', until));
  end if;
  return format('삭제함: %s %s%s, 쓴 사람 인정된 신고 %s회%s', r.target, r.qa_id, case when gone then ' (이미 지워진 글)' else '' end, n,
                case when until is null then '' else ', ' || to_char(until at time zone 'Asia/Seoul', 'MM/DD HH24:MI') || '까지 제한' end);
end $$;

-- 복구: 같은 글의 검토 중 신고를 다 닫음. 신고한 사람에게 다시 보임 (목록은 pending 신고만 숨김)
create or replace function admin_restore_report(p_report uuid, p_by text) returns text
language plpgsql security definer set search_path = public as $$
declare r report; eid uuid; u uuid;
begin
  select * into r from report where id = p_report;
  if r.id is null or r.status <> 'pending' then
    raise exception '검토 중인 신고가 아님: %', p_report;
  end if;
  select experience_id into eid from qa where id = r.qa_id;     -- 쓴 사람이 이미 지웠으면 null (신고는 그래도 닫음)
  for u in
    update report set status = 'restored', resolved_at = now(), resolved_by = p_by
    where qa_id = r.qa_id and target = r.target and status = 'pending' returning reporter_id
  loop
    perform notification_add(u, 'report_restored', jsonb_build_object('experience_id', eid, 'qa_id', r.qa_id));
  end loop;
  return format('복구함: %s %s', r.target, r.qa_id);
end $$;

-- 제한 해제 (잘못 적용됐을 때). 0회부터
create or replace function admin_lift_restriction(p_user uuid, p_by text) returns text
language plpgsql security definer set search_path = public as $$
begin
  update write_restriction set strikes = 0, restricted_until = null, lifted_by = p_by, lifted_at = now(), updated_at = now()
  where user_id = p_user;
  if not found then
    raise exception '제한 기록 없음: %', p_user;
  end if;
  perform notification_add(p_user, 'restriction_lifted', '{}'::jsonb);
  return format('해제함: %s', p_user);
end $$;

revoke execute on function admin_delete_report(uuid, text, text), admin_restore_report(uuid, text), admin_lift_restriction(uuid, text)
  from public, anon, authenticated;
