-- 소윤 01/02 기획 회의 → 기록 DB (하영 요청 mobile/docs/팀_질문.md 4장 S-04·06·07·08, B-03). 로컬 + Supabase.
-- 여러 번 돌려도 된다 (제약은 지우고 다시, 칸은 if not exists).

-- S-04 회차: 한 일 칸 추가(필수지만 예전 회차가 비어 있어 DB 는 0개도 받음 — 1개 이상은 앱이 검사), 감정은 선택(0~2개)
alter table experience_log
  add column if not exists did_chips    text[] not null default '{}' check (cardinality(did_chips) <= 3),
  add column if not exists custom_chips text[] not null default '{}' check (cardinality(custom_chips) <= 3);
alter table experience_log drop constraint if exists experience_log_emotion_chips_check;
alter table experience_log add constraint experience_log_emotion_chips_check check (cardinality(emotion_chips) <= 2);
grant insert (did_chips, custom_chips) on experience_log to authenticated;
grant update (did_chips, custom_chips) on experience_log to authenticated;

-- S-06 유형 '기타' (7개 이름은 그대로, J-18)
alter table experience drop constraint if exists experience_type_check;
alter table experience add constraint experience_type_check check (type in (
  '동아리·학회', '팀플·공모전', '대외활동', '학생회·행사', '아르바이트', '봉사·멘토링', '수업·캡스톤', '기타'));
alter table official_activity drop constraint if exists official_activity_type_check;
alter table official_activity add constraint official_activity_type_check check (type in (
  '동아리·학회', '팀플·공모전', '대외활동', '학생회·행사', '아르바이트', '봉사·멘토링', '수업·캡스톤', '기타'));

-- B-03 기록 id 를 앱이 만들어 보내도 됨 (회차처럼). 다시 보내면 PK 가 막음(23505). 안 보내면 기본값
grant insert (id) on experience to authenticated;

-- S-07 공식 활동 페이지 주소. 값은 나중에 채운다 (추측해서 넣지 않음)
alter table official_activity add column if not exists url text check (url ~ '^https://');

-- S-08 앞으로 쓰는 글의 공개 범위 (SET-02). null = 기록마다 묻기. 바꿔도 이미 쓴 글은 그대로 (01/02 확정)
-- 남의 프로필 응답에는 내보내지 않는다
alter table profile add column if not exists default_visibility text
  check (default_visibility in ('private', 'anonymous', 'profile'));
grant insert (default_visibility), update (default_visibility) on profile to authenticated;
