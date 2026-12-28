-- 카드 Q&A (소윤, 기능명세서 12/22 POL-12·QA-01~04). 로컬 + Supabase. 005 뒤에 적용. 여러 번 돌려도 됨.
-- 앱은 직접 못 읽고 못 쓴다. 남이 관련되고 규칙(개수·익명)이 붙어서 FastAPI(/v1/qa*, 카드 상세 qa[])로만 (CLAUDE.md 3장).
--   - 질문 유형 없음 (12/10), 질문 10~500자, 답변 1~500자. 질문 하나에 카드 주인 답변 하나
--   - 14일 지나도 접지 않음 (12/22) → status 칸 없이 answer 가 있으면 answered, 없으면 waiting
--   - 질문자는 답변 전까지만 질문을 고치거나 지움 (12/22). 검사는 서버
--   - 카드를 비공개로 내려도 지우지 않음. 다시 공개하면 돌아옴 (POL-17)
-- 칸 이름은 로컬 임시 테이블(000_stub, 이번에 지움)과 같다 — 재현 cards·search 가 이 이름으로 읽는다.

create table if not exists qa (
  id            uuid primary key default gen_random_uuid(),
  experience_id uuid not null references experience(id) on delete cascade,
  asker_id      uuid not null references auth.users(id) on delete cascade,   -- 앱에 절대 안 내려줌 (is_mine 으로만)
  question      text not null,
  answer        text,
  answered_at   timestamptz,           -- 처음 답한 시각. 답변을 지우면 null
  created_at    timestamptz not null default now()
);
-- 로컬 임시 테이블에서 넘어올 때: 유형 칸 빼고, 새 칸 더함
alter table qa drop column if exists type;
alter table qa add column if not exists answer_edited_at timestamptz;   -- 답변을 고친 시각. 있으면 '수정됨' (QA-04b)
alter table qa add column if not exists updated_at timestamptz not null default now();

alter table qa drop constraint if exists qa_question_length;
alter table qa add constraint qa_question_length check (char_length(btrim(question)) between 10 and 500);
alter table qa drop constraint if exists qa_answer_length;
alter table qa add constraint qa_answer_length check (answer is null or char_length(btrim(answer)) between 1 and 500);

create index if not exists qa_experience_idx on qa (experience_id, created_at);
create index if not exists qa_asker_idx on qa (asker_id, created_at);     -- 하루 5개·카드당 3개 셀 때

-- 나도 궁금해요 (QA-01-⑤): 1인 1회, 다시 누르면 행을 지움. 누른 사람도 답변 알림을 받음 (12/17)
create table if not exists qa_curious (
  qa_id      uuid not null references qa(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (qa_id, user_id)
);

alter table qa enable row level security;
alter table qa_curious enable row level security;
revoke all on qa, qa_curious from anon, authenticated;

-- ---------- 알림 ----------
-- 새 질문 → 카드 주인, 첫 답변 → 질문자: 재현 notify_on_qa (005). 답을 고칠 땐 old.answer 가 있어서 안 감
drop trigger if exists qa_notify_trg on qa;
create trigger qa_notify_trg after insert or update of answer on qa for each row execute function notify_on_qa();

-- 첫 답변 → 나도 궁금해요 누른 사람 (QA-04a-③, 12/17). 질문자·카드 주인은 빼고, 주인과 차단 관계인 사람도 뺌
create or replace function notify_curious_on_answer() returns trigger
language plpgsql security definer set search_path = public as $$
declare owner uuid; u uuid;
begin
  if new.answer is null or old.answer is not null then
    return new;
  end if;
  select user_id into owner from experience where id = new.experience_id;
  for u in
    select c.user_id from qa_curious c
    where c.qa_id = new.id and c.user_id <> new.asker_id and c.user_id <> owner
      and not exists (select 1 from block b where (b.user_id = owner and b.blocked_id = c.user_id)
                                             or (b.user_id = c.user_id and b.blocked_id = owner))
  loop
    perform notification_add(u, 'answer', jsonb_build_object('experience_id', new.experience_id, 'qa_id', new.id));
  end loop;
  return new;
end $$;
revoke execute on function notify_curious_on_answer() from public, anon, authenticated;

drop trigger if exists qa_curious_notify_trg on qa;
create trigger qa_curious_notify_trg after update of answer on qa for each row execute function notify_curious_on_answer();
