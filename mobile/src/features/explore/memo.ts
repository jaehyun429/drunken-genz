// 해봤어요 답 읽기·쓰기 (B-08 해결, 12/28 재현 #51 db/011 question.done_answer)
// 새로 쓸 때는 done_answer 에만. 예전(12/27~28)엔 칸이 없어 memo 에 "[해봤어요] " 줄로 넣었음 →
// 읽을 때 done_answer 가 비었으면 그 줄을 답으로 보여준다 (옛 데이터 호환). 팀 DB 일괄 이동은 안 함:
// 그 질문에 답을 새로 남기면 그때 memo 의 옛 줄을 지운다 (행마다 천천히 옮겨짐)
import type { MyQuestion, QuestionPatch } from '@/models';

// 호환용: 옛 memo 의 표시. 새로 붙이지 않는다
export const TRIED_ANSWER_PREFIX = '[해봤어요] ';

export type SplitMemo = { note: string; tried: string | null };

// 호환용: 옛 memo 를 메모·답으로 나눔. 사용자가 메모에 직접 "[해봤어요] " 줄을 쓰면 답으로 읽히는 약점은 그대로
export function splitMemo(memo: string | null): SplitMemo {
  const lines = (memo ?? '').split('\n');
  const triedLine = lines.find((l) => l.startsWith(TRIED_ANSWER_PREFIX));
  const note = lines.filter((l) => l !== triedLine).join('\n').trim();
  return { note, tried: triedLine ? triedLine.slice(TRIED_ANSWER_PREFIX.length).trim() || null : null };
}

// 화면이 보는 메모·답: 답은 done_answer 먼저, 없으면 옛 줄
export function questionMemo(q: Pick<MyQuestion, 'memo' | 'doneAnswer'>): SplitMemo {
  const legacy = splitMemo(q.memo);
  return { note: legacy.note, tried: q.doneAnswer ?? legacy.tried };
}

// 메모만 고칠 때: 옛 답 줄은 done_answer 로 옮겨지기 전까지만 남긴다 (지우면 답이 사라지니까)
export function memoPatch(q: Pick<MyQuestion, 'memo' | 'doneAnswer'>, note: string): QuestionPatch {
  const legacy = splitMemo(q.memo).tried;
  const keep = q.doneAnswer == null && legacy ? `\n${TRIED_ANSWER_PREFIX}${legacy}` : '';
  return { memo: `${note.trim()}${keep}`.trim() };
}

// 해봤어요 답을 남길 때: done_answer 에 쓰고, memo 에 옛 줄이 있으면 같이 지움. 빈 답이면 답은 안 건드림
export function doneAnswerPatch(q: Pick<MyQuestion, 'memo' | 'doneAnswer'>, answer: string): QuestionPatch {
  if (!answer.trim()) return {};
  const legacy = splitMemo(q.memo);
  return { doneAnswer: answer, ...(legacy.tried ? { memo: legacy.note } : {}) };
}
