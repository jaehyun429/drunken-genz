// 질문 메모 칸에 메모와 "해봤어요 답"을 같이 담는 임시 방식 (명세_차이 B-08, 12/27 하영 OK)
// 해볼 것 답 칸이 DB 에 없어(소윤에게 요청) question.memo 한 칸에: 답은 "[해봤어요] " 로 시작하는 줄 하나, 나머지는 메모
// 소윤이 칸을 만들면: 이 표시가 붙은 줄만 새 칸으로 옮기는 일회성 작업 (splitMemo 그대로 씀)
// 약점: 사용자가 메모에 직접 "[해봤어요] " 로 시작하는 줄을 쓰면 답으로 읽힘
export const TRIED_ANSWER_PREFIX = '[해봤어요] ';

export type SplitMemo = { note: string; tried: string | null };

export function splitMemo(memo: string | null): SplitMemo {
  const lines = (memo ?? '').split('\n');
  const triedLine = lines.find((l) => l.startsWith(TRIED_ANSWER_PREFIX));
  const note = lines.filter((l) => l !== triedLine).join('\n').trim();
  return { note, tried: triedLine ? triedLine.slice(TRIED_ANSWER_PREFIX.length).trim() || null : null };
}

// 메모·답 → 저장할 memo 한 칸. 둘 다 비면 '' (저장 때 null)
export function joinMemo({ note, tried }: SplitMemo): string {
  const t = tried?.replace(/\s*\n\s*/g, ' ').trim();
  return [note.trim(), t ? `${TRIED_ANSWER_PREFIX}${t}` : ''].filter(Boolean).join('\n');
}
