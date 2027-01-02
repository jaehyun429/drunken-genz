// 회차 기록 추가 로직 (REC-09a) — view 는 screens/LogNewScreen. 검사는 logFields.ts (결정표 2, B-14)
// ⚠️ 저장은 DB 대기: 지금 experience_log 는 한 일 칸이 없고 감정이 정확히 1개라 새 규칙대로 못 넣음 → real 은 repos.logs.saveReady = false 로 막음
// TODO(기획·소윤): 첫 회차 공개 범위 + "다음 회차도 같은 범위", 회차 미리보기 (결정표 3, B-15) — DB 칸·서버 API 가 생기면
// id 는 화면이 열릴 때 한 번 만든 UUID → 응답이 끊겨 다시 눌러도 같은 행 (CLAUDE.md 6장)
import { router, useLocalSearchParams } from 'expo-router';
import { uuid } from 'expo-modules-core';
import { useState } from 'react';

import { isAppError, repos } from '@/api';
import { didChipsFor, situationChipsFor, situationIsFreeInput } from '@/constants/choices';
import { ERROR_MESSAGES } from '@/constants/errors';
import { DID_CHIPS_MAX, LOG_EMOTION_MAX, LOG_ONE_LINER_MAX } from '@/constants/limits';
import { cleanChips, readFields, situationFull, toggleChip, toggleSituation } from '@/features/record/fields';
import { todayString } from '@/features/record/review';
import type { ExperienceLogInput } from '@/models';

import { useCreateLog, useMyExperience } from './hooks';
import { logProblems } from './logFields';

export function useLogNew() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const experience = useMyExperience(id);
  const create = useCreateLog(id ?? '');
  const [logId] = useState(() => uuid.v4());
  const [f, setF] = useState<ExperienceLogInput>(() => ({ logDate: todayString(), didChips: [], customChips: [], situationChips: [], emotionChips: [], oneLiner: '' }));
  const set = (patch: Partial<ExperienceLogInput>) => setF((prev) => ({ ...prev, ...patch }));

  const e = experience.data;
  const genre = e ? readFields({ genre: e.genre }).genre : null;
  const problems = logProblems(f, genre);
  const saveBlocked = !repos.logs.saveReady;
  const didOptions = didChipsFor(genre);
  const didFull = f.didChips.length + f.customChips.length >= DID_CHIPS_MAX;

  const save = () => {
    if (!id || saveBlocked || problems.length || create.isPending) return;
    create.mutate({ id: logId, input: f }, { onSuccess: () => router.back() });
  };

  const err = create.error;
  return {
    experience,
    ended: e?.status === 'done',
    title: e ? `${e.activityName} · ${e.genre} · ${e.role}` : '',
    fields: f,
    setLogDate: (logDate: string) => set({ logDate }),
    didOptions,
    didFull,
    // 넘치면 false (화면이 안내)
    toggleDid: (chip: string): boolean => {
      if (f.customChips.includes(chip)) set({ customChips: f.customChips.filter((c) => c !== chip) });
      else if (!f.didChips.includes(chip) && didFull) return false;
      else if (didOptions.includes(chip)) set({ didChips: toggleChip(f.didChips, chip, DID_CHIPS_MAX) });
      else set({ customChips: cleanChips([...f.customChips, chip]) });
      return true;
    },
    situationOptions: situationChipsFor(genre),
    situationFreeInput: situationIsFreeInput(genre),
    situationIsFull: situationFull(f.situationChips, ''),
    toggleSituation: (chip: string): boolean => {
      if (situationFull(f.situationChips, chip)) return false;
      set({ situationChips: toggleSituation(f.situationChips, chip) });
      return true;
    },
    toggleEmotion: (chip: string): boolean => {
      if (!f.emotionChips.includes(chip) && f.emotionChips.length >= LOG_EMOTION_MAX) return false;
      set({ emotionChips: toggleChip(f.emotionChips, chip, LOG_EMOTION_MAX) });
      return true;
    },
    setOneLiner: (t: string) => set({ oneLiner: t.slice(0, LOG_ONE_LINER_MAX) }),
    problems,
    saveBlocked,
    save,
    saving: create.isPending,
    // 끝난 활동이면 DB 가 거부 (RLS, ROUTING 4.4)
    errorText: err ? (isAppError(err) && err.code === 'FORBIDDEN' ? '끝난 활동이에요. 회차 기록은 진행 중인 활동에만 남길 수 있어요' : isAppError(err) ? `${ERROR_MESSAGES[err.code]} (${err.code})` : String(err)) : null,
  };
}
