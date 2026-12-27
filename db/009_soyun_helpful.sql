-- 도움이 된 이유 (소윤, 기능명세서 POL-14·QA-01-③·QA-03, 12/27 소윤 결정). 로컬 + Supabase. 008 뒤에 적용. 여러 번 돌려도 됨.
-- 작성자 답변의 👍 → 이유 모달 (라디오 5개, '기타'만 80자 필수). 카드 반응(EXP-02-⑥, 재현 reaction)과는 다른 것.
--   - **답변마다 1인 1회** (12/27). POL-14 '1카드 1회'를 답변 단위로 읽음 — 화면이 답변마다 👍, 모달이 답변을 보여주고,
--     답변을 지우면 이유도 지워짐(QA-04c). TODO(기획): POL-14 문구를 '1답변 1회'로 고칠지 지은 확인
--   - 👍 수는 모두에게 (피그마 QA-01 '👍 100'), 이유는 카드 주인에게만 (VAL-01)
--   - 점수·별점·부정 평가·숨기기 없음 (12/17). 취소도 없음
--   - 답변을 지우면 서버가 그 답변의 이유를 지움 (QA-04c-①). 질문이 지워지면 cascade
-- 앱 접근 없음. 쓰기는 POST /qa/{id}/helpful, 읽기는 카드 상세 qa[].

create table if not exists helpful_reason (
  id         uuid primary key default gen_random_uuid(),
  qa_id      uuid not null references qa(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  chip       text not null,
  text       text,
  created_at timestamptz not null default now()
);
-- 예전 명세(v0.3)에서 넘어올 때 대비: 안 쓰는 칸 빼기
alter table helpful_reason drop column if exists experience_id;
alter table helpful_reason drop column if exists hidden_by_owner;

alter table helpful_reason drop constraint if exists helpful_reason_chip;
alter table helpful_reason add constraint helpful_reason_chip check (chip in (
  '비슷한 상황에서 어떻게 판단할지 알게 됐어요', '바로 해볼 수 있는 방법을 얻었어요',
  '몰랐던 사정(인원·기간·비용 등)을 알게 됐어요', '내 경험과 비교해볼 수 있었어요', '기타'));
-- '기타'일 때만 글 (1~80자), 다른 것은 글 없음 (QA-03-②)
alter table helpful_reason drop constraint if exists helpful_reason_text;
alter table helpful_reason add constraint helpful_reason_text check (
  (chip = '기타' and text is not null and char_length(btrim(text)) between 1 and 80) or (chip <> '기타' and text is null));

create unique index if not exists helpful_reason_once on helpful_reason (qa_id, user_id);

alter table helpful_reason enable row level security;
revoke all on helpful_reason from anon, authenticated;

-- 카드 주인에게 helpful 알림 (NOTI '내 경험이 닿은 곳'). 같은 카드·같은 날은 한 행 (count +1), 푸시는 저녁 6시 (재현 PUSH_FIXED_HOUR)
-- 남긴 사람은 알리지 않음 (익명). 주인과 차단 관계면 안 만듦
create or replace function notify_on_helpful() returns trigger
language plpgsql security definer set search_path = public as $$
declare eid uuid; owner uuid;
begin
  select q.experience_id, e.user_id into eid, owner from qa q join experience e on e.id = q.experience_id where q.id = new.qa_id;
  if owner is null or owner = new.user_id
     or exists (select 1 from block b where (b.user_id = owner and b.blocked_id = new.user_id)
                                         or (b.user_id = new.user_id and b.blocked_id = owner)) then
    return new;
  end if;
  perform notification_add(owner, 'helpful', jsonb_build_object('experience_id', eid, 'qa_id', new.qa_id),
    'helpful:' || eid || ':' || to_char(now() at time zone 'Asia/Seoul', 'YYYY-MM-DD'));
  return new;
end $$;
revoke execute on function notify_on_helpful() from public, anon, authenticated;

drop trigger if exists helpful_notify_trg on helpful_reason;
create trigger helpful_notify_trg after insert on helpful_reason for each row execute function notify_on_helpful();
