// 회차 기록 mock (REC-09·09a). 메모리에만. 진행 중 경험 exp-2 에 예시 3개. 'exp-done-…' 이면 끝난 경험처럼 FORBIDDEN
import type { ExperienceLog } from '@/models';

import { AppError } from '../AppError';
import { toLogWrite } from '../dbMappers';
import type { LogRepo } from '../repositories';

import { mockDelay } from './config';

const seed = (id: string, logDate: string, situation: string, emotion: string, oneLiner: string): ExperienceLog => ({
  id,
  experienceId: 'exp-2',
  logDate,
  didChips: ['실험 설계'],
  situationChips: [situation],
  emotionChips: [emotion],
  oneLiner,
  createdAt: `${logDate}T12:00:00.000000+00:00`,
});

export function createMockLogRepo(): LogRepo {
  const logs: ExperienceLog[] = [
    seed('log-1', '2026-12-10', '처음 쓰는 기술', '좋았다', '실험 설계를 팀원들과 나눠서 맡았어'),
    seed('log-2', '2026-12-17', '막힘·오류', '재밌었다', '월요일부터 한 실험이 잘못된 걸 금요일에 알았어'),
    seed('log-3', '2026-12-24', '피드백 반영', '뿌듯했다', '재실험이 예상대로 나왔어. 원인은 배양 온도였어'),
  ];
  return {
    saveReady: true,
    async listMine({ experienceId }) {
      await mockDelay();
      return logs.filter((l) => l.experienceId === experienceId).sort((a, b) => (a.logDate === b.logDate ? b.createdAt.localeCompare(a.createdAt) : b.logDate.localeCompare(a.logDate)));
    },
    async createMine({ id, experienceId, input }) {
      await mockDelay();
      if (experienceId.startsWith('exp-done')) throw new AppError('FORBIDDEN', 'mock: 끝난 활동');
      if (logs.some((l) => l.id === id)) return; // 다시 보냄 = 성공
      const w = toLogWrite(id, experienceId, input);
      logs.push({ id, experienceId, logDate: w.log_date ?? input.logDate, didChips: [...input.didChips, ...input.customChips], situationChips: w.situation_chips ?? [], emotionChips: w.emotion_chips ?? [], oneLiner: w.one_liner ?? null, createdAt: new Date().toISOString() });
    },
  };
}
