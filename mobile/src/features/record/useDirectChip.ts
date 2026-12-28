// 칩 직접 입력 로직 (REC-04a-①, 12/28) — 모양과 분리 (ROADMAP 2.9). view 는 StepFields DirectInput
// 2~12자(명세) → 연락처 검사(서버 /v1/pii-check, 정규식) → 추가
// 서버 실패·시간 초과면 막지 않고 그냥 추가한다: 직접 입력은 비공개 기록의 칩이고, 공개할 때 서버가 연락처를 다시 검사해 경고한다
// (publish/router.py TEXT_FIELDS·pii_warnings). 검사 서버가 안 닿는다고 기록을 못 쓰게 하면 POL-22(실패해도 기록은 남김)에 어긋남
import { useState } from 'react';

import { repos } from '@/api';
import { CUSTOM_CHIP_MAX, CUSTOM_CHIP_MIN } from '@/constants/limits';

// TODO(기획): 문구 임시
export const DIRECT_CHIP_CONTACT_TEXT = '연락처는 칩에 넣을 수 없어요';

export function directChipProblem(text: string): string | null {
  const n = [...text.trim()].length;
  if (n < CUSTOM_CHIP_MIN || n > CUSTOM_CHIP_MAX) return `${CUSTOM_CHIP_MIN}~${CUSTOM_CHIP_MAX}자로 적어 주세요`;
  return null;
}

export function useDirectChip(onAdd: (chip: string) => void) {
  const [text, setText] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  // true = 추가됨 (입력칸 닫기)
  const submit = async (): Promise<boolean> => {
    const chip = text.trim();
    const p = directChipProblem(chip);
    if (p) {
      setProblem(p);
      return false;
    }
    setChecking(true);
    try {
      const result = await repos.pii.check(chip);
      if (result.found.length) {
        setProblem(DIRECT_CHIP_CONTACT_TEXT);
        return false;
      }
    } catch (e) {
      // 검사 실패(NETWORK·시간 초과 등) → 막지 않음 (위 주석)
      if (__DEV__) console.warn('[직접 입력] 연락처 검사 실패 — 그냥 추가', e);
    } finally {
      setChecking(false);
    }
    onAdd(chip);
    setText('');
    setProblem(null);
    return true;
  };

  return { text, setText: (t: string) => (setText(t), setProblem(null)), problem, checking, submit, reset: () => (setText(''), setProblem(null)) };
}
