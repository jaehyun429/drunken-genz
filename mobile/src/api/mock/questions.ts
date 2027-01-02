// 내 질문 목록 mock (P2-T6). 상태 시나리오를 버튼으로 바꿔 보고, mock regenerate·retry 가 이 상태를 바꾼다
// 서버 규칙 흉내: 새 생성이 done 되면 담지 않고 답 안 한 질문은 지움 / retry 는 batch 없으면 404, connection 실패가 아니면 400
import type { Tables } from '@/types/supabase';

import { AppError } from '../AppError';
import * as fx from '../__fixtures__/db';
import { toMyQuestion, toQuestionBatch, toQuestionUpdate } from '../dbMappers';
import { QUESTION_SAVE_MAX } from '@/constants/limits';
import type { BatchStarted } from '@/models';
import type { MyQuestionsRepo } from '../repositories';

import { mockDelay } from './config';

type QuestionRow = Tables<'question'>;
type BatchRow = Tables<'question_batch'>;

export const QUESTION_SCENARIOS = [
  'done',
  'doneNoNew',
  'noneRecent',
  'noneSlow',
  'noneExpired',
  'pendingThenDone',
  'pendingStuck',
  'failedConnection',
  'failedModel',
  'network',
] as const;
export type QuestionScenario = (typeof QUESTION_SCENARIOS)[number];

// pending 이 done 으로 바뀌기까지 (mock). 다시 읽기 몇 번 뒤 끝나는 게 보이게
const MOCK_BATCH_MS = 5000;
const ago = (ms: number) => new Date(Date.now() - ms).toISOString();
const MIN = 60 * 1000;

type State = { createdAt: string; batch: BatchRow | null; questions: QuestionRow[]; doneAt: number | null };

function newQuestions(experienceId: string, generation: number, at: string): QuestionRow[] {
  const q = (n: number, type: string, text: string, axis: string | null = null): QuestionRow => ({
    ...fx.questionRowBase,
    id: `q-${experienceId}-g${generation}-${n}`,
    experience_id: experienceId,
    generation,
    type,
    axis,
    text: generation > 1 ? `${text} (${generation}번째)` : text,
    created_at: at,
  });
  return [
    // exp-2 는 답을 쓴 더 적어보기가 하나 더 있음 (경험 상세 확인용, B-16)
    ...(experienceId === 'exp-2' && generation === 1 ? [{ ...q(0, 'write_more', '처음에 이 역할을 맡은 이유는 무엇이었나요?', 'role'), answer: '사람을 많이 만나 보고 싶어서' }] : []),
    q(1, 'write_more', '그때 가장 오래 걸린 일은 무엇이었나요?', 'did'),
    q(2, 'write_more', '범위를 줄이자고 누가 먼저 말했나요?', 'situation'),
    q(3, 'try_next', '포스터 대신 짧은 영상으로 홍보했다면?'),
    q(4, 'imagine', '마감이 일주일 더 있었다면 무엇을 했을까요?'),
  ];
}

function batch(experienceId: string, generation: number, patch: Partial<BatchRow>): BatchRow {
  return { ...fx.questionBatchRowBase, id: `batch-${experienceId}-g${generation}`, experience_id: experienceId, generation, ...patch };
}

function initial(scenario: QuestionScenario, experienceId: string): State {
  const at = ago(3 * 24 * 60 * MIN - 60 * MIN); // 기본: 71시간 전 저장 (sweep 범위 안)
  const done = (patch: Partial<BatchRow> = {}) => batch(experienceId, 1, { status: 'done', created_at: at, finished_at: at, ...patch });
  switch (scenario) {
    case 'done':
      return { createdAt: at, batch: done(), questions: newQuestions(experienceId, 1, at), doneAt: null };
    case 'doneNoNew':
      return { createdAt: at, batch: done({ generation: 2, id: `batch-${experienceId}-g2`, no_new: true, trigger: 'user' }), questions: newQuestions(experienceId, 1, at), doneAt: null };
    case 'noneRecent':
      return { createdAt: ago(1 * MIN), batch: null, questions: [], doneAt: null };
    case 'noneSlow':
      return { createdAt: ago(30 * MIN), batch: null, questions: [], doneAt: null };
    case 'noneExpired':
      return { createdAt: ago(100 * 60 * MIN), batch: null, questions: [], doneAt: null };
    case 'pendingThenDone':
      return { createdAt: ago(MIN), batch: batch(experienceId, 1, { status: 'pending', created_at: ago(0), finished_at: null }), questions: [], doneAt: Date.now() + MOCK_BATCH_MS };
    case 'pendingStuck':
      return { createdAt: ago(MIN), batch: batch(experienceId, 1, { status: 'pending', created_at: ago(0), finished_at: null }), questions: [], doneAt: null };
    case 'failedConnection':
      return { createdAt: at, batch: done({ status: 'failed', failure_reason: 'connection' }), questions: [], doneAt: null };
    case 'failedModel':
      return { createdAt: at, batch: done({ status: 'failed', failure_reason: 'model' }), questions: [], doneAt: null };
    case 'network':
      return { createdAt: at, batch: null, questions: [], doneAt: null };
  }
}

export function createMockQuestionStore(firstScenario: QuestionScenario = 'done') {
  let scenario = firstScenario;
  const states = new Map<string, State>();
  const get = (experienceId: string) => {
    let s = states.get(experienceId);
    if (!s) {
      s = initial(scenario, experienceId);
      states.set(experienceId, s);
    }
    // 진행 중이 끝날 시간이면 done 으로: 담았거나 답한 질문만 남기고 새 4개
    if (s.batch?.status === 'pending' && s.doneAt !== null && Date.now() >= s.doneAt) {
      const now = new Date().toISOString();
      s.batch = { ...s.batch, status: 'done', finished_at: now };
      s.questions = [...s.questions.filter((q) => q.saved || q.answer !== null), ...newQuestions(experienceId, s.batch.generation, now)];
      s.doneAt = null;
    }
    return s;
  };
  const findIn = (id: string) => [...states.values()].flatMap((s) => s.questions).find((q) => q.id === id) ?? null;
  // 바로 주소로 들어온 경우(딥링크·알림): exp-1 질문을 먼저 만들어 두고 찾음. 뼈대 MOCK_ID 'q-1' 은 fixture 질문
  const findRow = (id: string) => {
    if (!findIn(id)) get('exp-1');
    return findIn(id) ?? (id === fx.questionRowBase.id ? (seededQ1 ??= { ...fx.questionRowBase }) : null);
  };
  let seededQ1: QuestionRow | null = null;
  // 다른 기록에서 담아 둔 질문 (mock 은 숫자만): 담기 20개 한도 확인용
  let savedElsewhere = 3;
  const savedRows = () => savedElsewhere + [...states.values()].flatMap((s) => s.questions).filter((q) => q.saved).length;
  const started = (b: BatchRow): BatchStarted => ({ batchId: b.id, status: 'pending', generation: b.generation, note: null });

  const repo: MyQuestionsRepo = {
    async forExperience({ experienceId }) {
      await mockDelay();
      if (scenario === 'network') throw new AppError('NETWORK', 'mock: 질문 목록 NETWORK');
      if (experienceId === 'exp-other') throw new AppError('NOT_FOUND', 'mock: 남의 경험');
      const s = get(experienceId);
      return { experienceCreatedAt: s.createdAt, batch: s.batch ? toQuestionBatch(s.batch) : null, questions: s.questions.map(toMyQuestion) };
    },
    async getOne({ id }) {
      await mockDelay();
      const row = findRow(id);
      if (!row) throw new AppError('NOT_FOUND', 'mock: 질문 없음');
      return toMyQuestion(row);
    },
    async update({ id, patch }) {
      await mockDelay();
      const row = findRow(id);
      if (!row) throw new AppError('NOT_FOUND', 'mock: 질문 없음');
      const next = { ...row, ...toQuestionUpdate(patch) } as QuestionRow;
      // DB 트리거 흉내: 담기 20개 (db/002 question_saved_limit)
      if (next.saved && !row.saved && savedRows() >= QUESTION_SAVE_MAX) throw new AppError('QUESTION_SAVE_LIMIT', 'mock');
      if (next.type === 'write_more' && next.saved) throw new AppError('VALIDATION_FAILED', 'mock: 더 적어보기는 담기 없음');
      Object.assign(row, next);
      return toMyQuestion(row);
    },
    async listAll() {
      await mockDelay();
      get('exp-1');
      get('exp-2');
      return [...states.values()].flatMap((s) => s.questions).map(toMyQuestion);
    },
    async savedCount() {
      await mockDelay();
      return savedRows();
    },
  };

  return {
    repo,
    setScenario(next: QuestionScenario) {
      scenario = next;
      states.clear();
    },
    scenario: () => scenario,
    // 담기 한도 확인용 (테스트·시나리오 버튼)
    setSavedElsewhere(n: number) {
      savedElsewhere = n;
    },
    // 서버 regenerate 흉내 (횟수 검사는 mock/index.ts). 이미 생성 중이면 그 batch
    regenerate(experienceId: string): BatchStarted {
      const s = get(experienceId);
      if (s.batch?.status === 'pending') return { ...started(s.batch), note: '이미 생성 중' };
      const generation = (s.batch?.generation ?? 0) + 1;
      s.batch = batch(experienceId, generation, { status: 'pending', trigger: 'user', created_at: new Date().toISOString(), finished_at: null });
      s.doneAt = Date.now() + MOCK_BATCH_MS;
      return started(s.batch);
    },
    // 서버 retry 흉내: 마지막 batch 가 connection 실패여야 함
    retry(experienceId: string): BatchStarted {
      const s = get(experienceId);
      if (!s.batch) throw new AppError('NOT_FOUND', 'mock: 생성 기록 없음', { status: 404 });
      if (s.batch.status !== 'failed' || s.batch.failure_reason !== 'connection') {
        throw new AppError('VALIDATION_FAILED', 'mock: 다시 시도할 수 있는 상태가 아님', {
          status: 400,
          details: { status: s.batch.status, failure_reason: s.batch.failure_reason },
        });
      }
      s.batch = { ...s.batch, status: 'pending', failure_reason: null, finished_at: null };
      s.doneAt = Date.now() + MOCK_BATCH_MS;
      return started(s.batch);
    },
  };
}

// 앱이 쓰는 mock 하나 (src/api/index.ts → createMockRepos). 가짜 세션 화면의 시나리오 버튼이 이걸 바꾼다
export const defaultMockQuestionStore = createMockQuestionStore();
export function setMockQuestionScenario(s: QuestionScenario) {
  defaultMockQuestionStore.setScenario(s);
}
