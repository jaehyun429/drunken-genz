-- 닉네임 규칙 (소윤, 12/22 기능명세서 POL-35): 2~10자, 다른 사람과 같으면 안 됨. 로컬 + Supabase. 여러 번 돌려도 됨.
-- 앱이 profile 에 직접 쓰므로 DB 가 막는다. 앱은 에러의 제약 이름으로 문구를 고른다:
--   profile_nickname_length (23514)     글자 수
--   profile_nickname_no_contact (23514) 연락처 모양 (000_soyun_record.sql, 그대로)
--   profile_nickname_unique (23505)     이미 있는 닉네임
--
-- Supabase 에 적용하기 전에 확인 (둘 다 0 이어야 적용됨):
--   select count(*) from profile where char_length(btrim(nickname)) > 10;
--   select count(*) - count(distinct lower(btrim(nickname))) from profile;

-- 000 에서 이름 없이 만든 2~12자 제약 (Postgres 가 profile_nickname_check 로 이름 붙임) → 이름 있는 2~10자로
alter table profile drop constraint if exists profile_nickname_check;
alter table profile drop constraint if exists profile_nickname_length;
alter table profile add constraint profile_nickname_length check (char_length(btrim(nickname)) between 2 and 10);

-- 앞뒤 띄어쓰기·영문 대소문자만 다른 것도 같은 닉네임으로 본다. TODO(기획): 대소문자 구분 여부
create unique index if not exists profile_nickname_unique on profile (lower(btrim(nickname)));
