-- 닉네임 글자 규칙 (소윤, 지은 1/2 답 — POL-35 "중복 불가"의 기준): 띄어쓰기·영문 대문자 불가. 로컬 + Supabase. 012 뒤에. 여러 번 돌려도 됨.
-- 앱은 에러의 제약 이름으로 문구를 고른다 (007 표에 하나 더):
--   profile_nickname_chars (23514)   띄어쓰기나 영문 대문자가 있음
-- 대문자를 막으니 중복(profile_nickname_unique, lower(btrim)) 은 그대로 둬도 같은 뜻.
--
-- Supabase 에 적용하기 전에 확인 (0 이어야 적용됨):
--   select count(*) from profile where nickname ~ '\s' or nickname <> lower(nickname);

alter table profile drop constraint if exists profile_nickname_chars;
alter table profile add constraint profile_nickname_chars check (nickname !~ '\s' and nickname = lower(nickname));
