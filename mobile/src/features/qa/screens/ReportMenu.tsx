// 화면 머리의 ⋯ → 신고 메뉴 (카드·작성자·AI 질문, 01/02). 고르면 /report 시트. 항목이 없으면 ⋯ 도 없음
import { router, type Href } from 'expo-router';
import { useState } from 'react';

import { BottomSheet, SheetRow } from '@/components';
import type { ReportTarget } from '@/models';

type Item = { label: string; targetType: ReportTarget; targetId: string };

export function useReportMenu(items: Item[]) {
  const [open, setOpen] = useState(false);
  const go = ({ targetType, targetId }: Item) => {
    setOpen(false);
    router.push({ pathname: '/report', params: { targetType, targetId } } as unknown as Href);
  };
  return {
    action: items.length ? { icon: 'meatball' as const, accessibilityLabel: '더 보기', onPress: () => setOpen(true) } : undefined,
    sheet: (
      <BottomSheet visible={open && items.length > 0} onClose={() => setOpen(false)} title="더 보기">
        {items.map((i) => (
          <SheetRow key={i.targetType} label={i.label} onPress={() => go(i)} />
        ))}
      </BottomSheet>
    ),
  };
}
