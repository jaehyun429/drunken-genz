// 기록 draft 스토어 (ROUTING 4.3). 단계 화면은 이 스토어만 읽고 쓴다. 서버 저장은 저장 완료 때 한 번 (P2-T5)
// - newDraft: 새 기록. 폰에만 저장(persist), 7일 보관. 서버에 올리지 않는다 (CLAUDE.md 6장)
// - editDrafts: 수정 모드. editId 별로 따로, persist 안 함 — 같은 칸을 쓰면 쓰다 만 새 기록을 덮어씀
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { isDraftExpired, type Draft, type RecordStep } from './draft';

type DraftState = {
  newDraft: Draft | null;
  editDrafts: Record<string, Draft>;
  // 단계를 열었을 때. editId 가 있으면 수정 칸, 없으면 새 기록 칸
  touchStep: (step: RecordStep, editId?: string) => void;
  // 칸 하나 채우기
  setField: (key: string, value: unknown, editId?: string) => void;
  // 칸 여러 개를 한 번에 (수정 모드: 저장된 경험으로 채움, 충돌 뒤 다시 불러오기 — P2-T5a)
  setFields: (fields: Record<string, unknown>, editId?: string) => void;
  // 새로 쓰기·저장 완료
  clearNew: () => void;
  // 수정 그만두기·저장 완료
  clearEdit: (editId: string) => void;
};

const empty = (step: RecordStep): Draft => ({ fields: {}, lastStep: step, savedAt: Date.now() });

export const useDraftStore = create<DraftState>()(
  persist(
    (set) => ({
      newDraft: null,
      editDrafts: {},
      touchStep: (step, editId) =>
        set((s) =>
          editId
            ? { editDrafts: { ...s.editDrafts, [editId]: { ...(s.editDrafts[editId] ?? empty(step)), lastStep: step } } }
            : { newDraft: { ...(s.newDraft ?? empty(step)), lastStep: step } },
        ),
      setField: (key, value, editId) =>
        set((s) => {
          if (editId) {
            const d = s.editDrafts[editId] ?? empty('activity');
            return { editDrafts: { ...s.editDrafts, [editId]: { ...d, fields: { ...d.fields, [key]: value }, savedAt: Date.now() } } };
          }
          const d = s.newDraft ?? empty('activity');
          return { newDraft: { ...d, fields: { ...d.fields, [key]: value }, savedAt: Date.now() } };
        }),
      setFields: (fields, editId) =>
        set((s) => {
          if (editId) {
            const d = s.editDrafts[editId] ?? empty('activity');
            return { editDrafts: { ...s.editDrafts, [editId]: { ...d, fields: { ...d.fields, ...fields }, savedAt: Date.now() } } };
          }
          const d = s.newDraft ?? empty('activity');
          return { newDraft: { ...d, fields: { ...d.fields, ...fields }, savedAt: Date.now() } };
        }),
      clearNew: () => set({ newDraft: null }),
      clearEdit: (editId) =>
        set((s) => {
          const { [editId]: _removed, ...rest } = s.editDrafts;
          return { editDrafts: rest };
        }),
    }),
    {
      name: 'record-draft',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      // 새 기록만 폰에 남긴다
      partialize: (s) => ({ newDraft: s.newDraft }),
      // 다시 켤 때 7일 지난 draft 는 버린다
      merge: (persisted, current) => {
        const saved = (persisted as { newDraft?: Draft | null } | undefined)?.newDraft ?? null;
        return { ...current, newDraft: saved && !isDraftExpired(saved, Date.now()) ? saved : null };
      },
    },
  ),
);

// 폰 저장소에서 다 불러왔는지. 불러오기 전에 "이어쓸 게 없다"고 판단하지 않게
export function useDraftHydrated(): boolean {
  return useSyncExternalStore(
    (onChange) => useDraftStore.persist.onFinishHydration(onChange),
    () => useDraftStore.persist.hasHydrated(),
    () => false,
  );
}
