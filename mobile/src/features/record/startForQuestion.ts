// 탐색 "이미 해봤어요 → 새 기록 남기기" (EXP-01b-③): 빈 기록 1단계로, 누른 질문을 기록 화면 위에 띄우고, 저장하면 그 질문에 자동 연결
// 질문은 draft 칸(LINK_QUESTION_KEY)으로 넘김 — 주소에 싣지 않아 ROUTING 4.3 params 는 그대로 (?editId 만)
import { router, type Href } from 'expo-router';

import type { MyQuestion } from '@/models';
import { confirm } from '@/navigation/confirm';

import { hasContent } from './draft';
import { useDraftStore } from './draftStore';

export const LINK_QUESTION_KEY = '__linkQuestion';
export type LinkQuestion = { id: string; text: string };

export function readLinkQuestion(raw: unknown): LinkQuestion | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  return typeof r.id === 'string' && typeof r.text === 'string' ? { id: r.id, text: r.text } : null;
}

export async function startRecordForQuestion(question: Pick<MyQuestion, 'id' | 'text'>): Promise<void> {
  const store = useDraftStore.getState();
  // 쓰다 만 새 기록이 있으면 묻는다 (빈 기록으로 시작해야 해서)
  if (hasContent(store.newDraft)) {
    const ok = await confirm({ title: '쓰다 만 기록이 있어요', message: '지우고 이 질문으로 새로 쓸까요?', ok: '새로 쓰기', cancel: '취소' });
    if (!ok) return;
  }
  store.clearNew();
  store.setField(LINK_QUESTION_KEY, { id: question.id, text: question.text } satisfies LinkQuestion);
  router.push('/record/activity' as Href);
}
