// 기록 플로우 공통 (ROUTING 4.3). record/_layout 이 감싸고, 단계 화면이 꺼내 쓴다
// - 닫기 확인: 기록 모달을 닫으려 할 때(닫기 버튼·안드로이드 뒤로·제스처) 쓴 내용이 있으면 묻는다
// - 저장 후 닫기: finish(href) — 확인 없이 기록 모달 전체를 닫고 href 로 (뒤로가기로 기록 화면에 안 돌아감)
import { router, useGlobalSearchParams, usePreventRemove, type Href } from 'expo-router';
import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';

import { confirm } from '@/navigation/confirm';

import { hasContent } from './draft';
import { useDraftStore } from './draftStore';

type RecordFlow = {
  // 수정 모드면 고치는 경험 id (?editId=). 새 기록이면 undefined
  editId: string | undefined;
  finish: (href: Href) => void;
};

const RecordFlowContext = createContext<RecordFlow | null>(null);

export function RecordFlowProvider({ children }: { children: ReactNode }) {
  const { editId: rawEditId } = useGlobalSearchParams<{ editId?: string }>();
  const editId = rawEditId || undefined;
  const draft = useDraftStore((s) => (editId ? s.editDrafts[editId] : s.newDraft));
  const clearNew = useDraftStore((s) => s.clearNew);
  const clearEdit = useDraftStore((s) => s.clearEdit);

  // 기록 모달(이 레이아웃의 route)이 빠지려 할 때만 걸린다. 단계 사이 뒤로가기는 모달 안이라 안 걸림
  const disablePrevention = usePreventRemove(hasContent(draft), ({ repeat }) => {
    const ask = editId
      ? // TODO(기획): 수정 모드 닫기 문구. ROUTING 4.3 에는 새 기록 문구만 있음
        { title: '수정을 그만둘까요?', ok: '그만두기', cancel: '계속 수정' }
      : { title: '임시저장하고 나갈까요?', ok: '나가기', cancel: '계속 쓰기' };
    void confirm(ask).then((ok) => {
      if (!ok) return;
      // 새 기록은 폰에 남겨 둔다 (다음에 "이어서 쓸까요?"). 수정 내용은 persist 하지 않으므로 버린다
      if (editId) clearEdit(editId);
      repeat();
    });
  });

  const finish = useCallback(
    (href: Href) => {
      disablePrevention();
      if (editId) clearEdit(editId);
      else clearNew();
      // 기록 단계 화면들을 먼저 다 걷고(dismissAll) → 그 자리를 href 로 replace. 바깥 화면이면 기록 모달 route 가 통째로 바뀌고,
      // 기록 주소(더 수정하기)면 기록 Stack 안에 그 화면 하나만 남는다 (12/27 에뮬레이터: 저장 뒤 뒤로가기로 빈 기록 단계에 돌아가던 문제)
      if (router.canDismiss()) router.dismissAll();
      router.replace(href);
    },
    [disablePrevention, editId, clearEdit, clearNew],
  );

  const value = useMemo(() => ({ editId, finish }), [editId, finish]);
  return <RecordFlowContext.Provider value={value}>{children}</RecordFlowContext.Provider>;
}

export function useRecordFlow(): RecordFlow {
  const value = useContext(RecordFlowContext);
  if (!value) throw new Error('useRecordFlow 는 record/_layout 안에서만 쓴다');
  return value;
}
