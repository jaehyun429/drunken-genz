-- 소윤 닉네임 자동 생성 (12/28 회의: 처음엔 자동으로 정해 주고 사용자가 바꿈, 꾸밈말 + 명사, 상처받을 말 X). 로컬 + Supabase.
-- 앱이 profile 을 nickname 없이 insert 하면 gen_nickname() 이 정한다. nickname 을 넣으면 그 값을 씀 (지금 앱 코드도 안 깨짐).
-- 목록은 여기 한 곳에만 (앱·서버에 안 둠). 빼거나 더할 말은 ~/Downloads/2027-01-02_닉네임샘플.md (1/5 회의에서 지은 확인) → 배열만 고치면 됨.
-- 띄어쓰기 없음·동물 없음: Q&A 익명 닉네임("부지런한 펭귄")과 헷갈리지 않게. 여러 번 돌려도 됨.

create or replace function gen_nickname() returns text
  language plpgsql volatile
  security definer               -- profile RLS 는 본인 행만 보여서, 남이 쓰는 닉네임을 보려면 필요
  set search_path = public
as $$
declare
  adj  text[] := array['반짝이는','포근한','씩씩한','느긋한','다정한','상냥한','명랑한','차분한','든든한','산뜻한',
                       '싱그러운','고요한','따뜻한','말랑한','보송한','살랑이는','빛나는','맑은','푸른','환한',
                       '단단한','용감한','꼼꼼한','성실한','유쾌한','힘찬','즐거운','신나는','설레는','향긋한',
                       '시원한','은은한','잔잔한','너그러운','부드러운','동그란','폭신한','꿋꿋한','늠름한','영리한',
                       '슬기로운','재치있는','반가운','상큼한','고운','아늑한','해맑은','새로운','알찬','정다운'];
  noun text[] := array['구름','별빛','새싹','조약돌','바람','연필','책갈피','우산','햇살','달빛',
                       '이슬','노을','무지개','파도','물결','숲길','나뭇잎','솔방울','꽃잎','씨앗',
                       '단풍','눈송이','빗방울','별똥별','하늘','바다','호수','시냇물','언덕','등대',
                       '풍선','종이배','종이비행기','크레파스','지우개','공책','편지','엽서','나침반','망원경',
                       '돛단배','기차','자전거','모래알','소나기','오솔길','봄비','은하수','새벽','메아리'];
  nick text;
begin
  for i in 1..20 loop
    nick := adj[1 + floor(random() * array_length(adj, 1))::int] || noun[1 + floor(random() * array_length(noun, 1))::int];
    if not exists (select 1 from profile where lower(btrim(nickname)) = nick) then
      return nick;
    end if;
  end loop;
  -- 20번 다 겹치면 8자 이하 조합 + 숫자 2자리 (10자 안, 숫자 2자리라 연락처 모양 아님). 그래도 겹치면 unique 가 막고 앱이 한 번 다시 보냄
  -- ponytail: 2,500가지 × 숫자 90. 사용자가 수만 명이 되면 목록을 늘린다
  loop
    nick := adj[1 + floor(random() * array_length(adj, 1))::int] || noun[1 + floor(random() * array_length(noun, 1))::int];
    exit when char_length(nick) <= 8;
  end loop;
  return nick || (10 + floor(random() * 90))::int;
end $$;

revoke all on function gen_nickname() from public, anon;     -- Supabase 기본 권한이 anon 에도 주므로 같이 뺌
grant execute on function gen_nickname() to authenticated, service_role;   -- 앱이 insert 할 때 기본값으로 불림

alter table profile alter column nickname set default gen_nickname();
