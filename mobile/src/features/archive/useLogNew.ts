// 회차 기록 추가 로직 (REC-09a, 12/28) — view 는 screens/LogNewScreen
// DB(experience_log) 기준으로: 상황 1~2개 필수, 감정 1개 필수, 한 줄 100자 (db/000:183~185). 명세(한 일 3·상황 2·감정 2·"칩 1개 또는 한 줄")와 다름 → B-14
// id 는 화면이 열릴 때 한 번 만든 UUID → 응답이 끊겨 다시 눌러도 같은 행 (CLAUDE.md 6장)
import { router, useLocalSearchParams } from 'expo-router';
import { uuid } from 'expo-modules-core';
import { useState } from 'react';

import { isAppError } from '@/api';
import { situationChipsFor } from '@/constants/choices';
import { ERROR_MESSAGES } from '@/constants/errors';
import { LOG_EMOTION_COUNT, LOG_ONE_LINER_MAX, LOG_SITUATION_MAX, LOG_SITUATION_MIN } from '@/constants/limits';
import { readFields } from '@/features/record/fields';
import { todayString } from '@/features/record/review';

import { useCreateLog, useMyExperience } from './hooks';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function useLogNew() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const experience = useMyExperience(id);
  const create = useCreateLog(id ?? '');
  const [logId] = useState(() => uuid.v4());
  const [logDate, setLogDate] = useState(todayString());
  const [situation, setSituation] = useState<string[]>([]);
  const [emotion, setEmotion] = useState<string[]>([]);
  const [oneLiner, setOneLiner] = useState('');

  const e = experience.data;
  const genre = e ? readFields({ genre: e.genre }).genre : null;
  const problems = [
    !DATE.test(logDate) ? '날짜는 2026-12-28 처럼' : null,
    situation.length < LOG_SITUATION_MIN ? `상황을 ${LOG_SITUATION_MIN}개 이상 골라 주세요` : null,
    emotion.length !== LOG_EMOTION_COUNT ? `감정을 ${LOG_EMOTION_COUNT}개 골라 주세요` : null,
  ].filter((p): p is string => !!p);

  const toggle = (list: string[], set: (v: string[]) => void, max: number) => (chip: string) =>
    set(list.includes(chip) ? list.filter((c) => c !== chip) : max === 1 ? [chip] : list.length >= max ? list : [...list, chip]);

  const save = () => {
    if (!id || problems.length || create.isPending) return;
    create.mutate({ id: logId, input: { logDate, situationChips: situation, emotionChips: emotion, oneLiner } }, { onSuccess: () => router.back() });
  };

  const err = create.error;
  return {
    experience,
    ended: e?.status === 'done',
    title: e ? `${e.activityName} · ${e.genre} · ${e.role}` : '',
    logDate,
    setLogDate,
    situationOptions: situationChipsFor(genre),
    situation,
    toggleSituation: toggle(situation, setSituation, LOG_SITUATION_MAX),
    emotion,
    toggleEmotion: toggle(emotion, setEmotion, LOG_EMOTION_COUNT),
    oneLiner,
    setOneLiner: (t: string) => setOneLiner(t.slice(0, LOG_ONE_LINER_MAX)),
    problems,
    save,
    saving: create.isPending,
    // 끝난 활동이면 DB 가 거부 (RLS, ROUTING 4.4)
    errorText: err ? (isAppError(err) && err.code === 'FORBIDDEN' ? '끝난 활동이에요. 회차 기록은 진행 중인 활동에만 남길 수 있어요' : isAppError(err) ? `${ERROR_MESSAGES[err.code]} (${err.code})` : String(err)) : null,
  };
}
