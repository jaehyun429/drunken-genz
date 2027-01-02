-- 도움이 됐어요 = 담기 (기획 23장 POL-36, 01/01 지은, 이슈 #66). 012 다음에 적용. (013 은 소윤 닉네임 규칙)
-- 담기 표를 따로 두지 않는다. 담기 = reaction 의 '도움이 됐어요' 한 줄이고, 이유도 같은 줄에 둔다.
-- 그래서 취소(행 삭제)하면 반응, 담기, 이유가 한 번에 없어진다.

alter table reaction add column if not exists id          uuid not null default gen_random_uuid();
alter table reaction add column if not exists helped_at   timestamptz;   -- '도움이 됐어요'로 담은 시각
alter table reaction add column if not exists reason_chip text;          -- 답변 👍 이유와 같은 다섯 칩 (constants.HELPFUL_CHIPS)
alter table reaction add column if not exists reason_text text;          -- '기타'일 때만
alter table reaction add column if not exists reason_at   timestamptz;

create unique index if not exists reaction_id_key on reaction (id);

-- 예전에 남긴 '도움이 됐어요'도 담은 것으로 친다
update reaction set helped_at = created_at where chip = '도움이 됐어요' and helped_at is null;

alter table reaction drop constraint if exists reaction_help_check;
alter table reaction add  constraint reaction_help_check check (
  (chip = '도움이 됐어요') = (helped_at is not null)
  and (reason_chip is null or chip = '도움이 됐어요')
  and (reason_chip is null) = (reason_at is null)
  and (reason_text is null or (reason_chip = '기타' and char_length(reason_text) between 1 and 80))
  and (reason_chip is distinct from '기타' or reason_text is not null));

-- 내가 담은 카드를 최근 순으로, 내 카드가 받은 것을 카드별로
create index if not exists reaction_helped_idx on reaction (user_id, helped_at desc) where helped_at is not null;
create index if not exists reaction_card_helped_idx on reaction (experience_id, helped_at desc) where helped_at is not null;

-- 앱은 여전히 이 표를 직접 못 읽고 못 쓴다 (006). 쓰기는 PUT·DELETE /cards/{id}/help, POST /cards/{id}/help/reason
