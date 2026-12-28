-- 011: "이미 해봤어요" 답 칸 + 카드 반응 칩 두 개 추가 (재현, 12/28). 여러 번 돌려도 됨.
-- 둘 다 지은님 프로토타입(12/10)에 있고 정책은 아직 미정이라 임시값으로 넣는다 (하영 명세_차이 B-07·B-08).

-- 1) 해볼 것 질문에 "이미 해봤어요"를 누르고 남기는 답 (EXP-01b-2-③, 선택).
--    지금까지 앱이 memo 에 넣던 것을 옮길 칸. 앱이 직접 쓴다 (memo 와 같은 방식).
--    TODO(기획): 길이. 더 적어보기 답·보강글과 같게 80자로 둠 (constants.QUESTION_DONE_ANSWER_MAX 와 같아야 함)
--    TODO(기획): 이 답을 분석·질문 생성 입력에 넣을지. 지금은 안 넣는다 (서버는 이 칸을 읽지 않음)
alter table question add column if not exists done_answer text;
alter table question drop constraint if exists question_done_answer_check;
alter table question add  constraint question_done_answer_check check (
  done_answer is null or (type <> 'write_more' and char_length(done_answer) between 1 and 80));
grant update (done_answer) on question to authenticated;

-- 2) 반응 칩 (EXP-02-⑥). 새 두 개를 받는다. 예전 세 개도 그대로 받는다 (이미 쌓인 행, 아직 안 바꾼 앱).
--    TODO(기획): 예전 세 개를 없앨지, 긍정 반응을 작성자에게 보여줄지. 지금은 작성자에게 안 보임 그대로
alter table reaction drop constraint if exists reaction_chip_check;
alter table reaction add  constraint reaction_chip_check check (chip in (
  '도움이 됐어요', '관련성이 부족해요', '나도 그랬어', '나는 반대였어', '다른 상황이었어'));
