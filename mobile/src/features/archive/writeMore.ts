// 답을 쓴 '더 적어보기' 질문만 (내 기록 상세, B-16). 순수 함수 — writeMore.test.ts
import type { MyQuestion } from '@/models';

export type AnsweredQuestion = { id: string; text: string; answer: string };

export function answeredWriteMore(questions: Pick<MyQuestion, 'id' | 'type' | 'text' | 'answer'>[]): AnsweredQuestion[] {
  return questions.flatMap((q) => {
    const answer = q.type === 'write_more' ? q.answer?.trim() : '';
    return answer ? [{ id: q.id, text: q.text, answer }] : [];
  });
}
