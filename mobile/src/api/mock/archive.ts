// 보관소 mock (P2-T4). real 과 같은 규칙: 내 것만(user_id), created_at desc·id desc, cursor "created_at|id"
// 시각 비교는 DB 처럼 마이크로초까지 (글자 비교·Date 비교 둘 다 틀릴 수 있어 숫자로 바꿔서 비교만, cursor 는 글자 그대로)
import { ARCHIVE_PAGE_SIZE, EXPERIENCE_BRIEF_MAX } from '@/constants/limits';
import type { Tables } from '@/types/supabase';

import { AppError, versionConflict } from '../AppError';
import { makeArchiveCursor, parseArchiveCursor } from '../archiveCursor';
import * as fx from '../__fixtures__/db';
import { toExperienceWrite, toMyExperience, toMyExperienceBrief } from '../dbMappers';
import type { ArchiveRepo } from '../repositories';

import { mockArchiveScenario, mockDelay, setMockArchiveScenario } from './config';

type Row = Tables<'experience'>;

// "2026-12-10T01:02:03.123456+00:00" → 1970 부터의 마이크로초 (BigInt). 비교에만 쓴다
export function timestampMicros(value: string): bigint {
  const m = /^(.+T\d{2}:\d{2}:\d{2})(?:\.(\d{1,6}))?(Z|[+-]\d{2}:\d{2})$/.exec(value);
  if (!m) throw new Error(`시각 모양이 아님: ${value}`);
  const ms = Date.parse(`${m[1]}${m[3]}`); // 초까지만 Date 로 — 소수 자리는 따로
  return BigInt(ms) * 1000n + BigInt((m[2] ?? '').padEnd(6, '0'));
}

// created_at desc, id desc
function newerFirst(a: Row, b: Row): number {
  const ta = timestampMicros(a.created_at);
  const tb = timestampMicros(b.created_at);
  if (ta !== tb) return ta > tb ? -1 : 1;
  return a.id > b.id ? -1 : a.id < b.id ? 1 : 0;
}

// mock 이 만드는 시각: PostgREST 모양(소수 6자리 +00:00), 같은 밀리초 안에서도 겹치지 않게 마이크로초를 하나씩 올림
let tick = 0;
function nowTimestamp(): string {
  const iso = new Date().toISOString(); // 2026-12-27T06:00:00.123Z
  tick = (tick + 1) % 1000;
  return `${iso.slice(0, 23)}${String(tick).padStart(3, '0')}+00:00`;
}

export function createMockArchiveRepo(rows: Row[] = [...fx.archiveRows, fx.otherUsersRow], pageSize = ARCHIVE_PAGE_SIZE): ArchiveRepo {
  let created = 0;
  const scenarioError = () => {
    if (mockArchiveScenario() === 'network') throw new AppError('NETWORK', 'mock: 보관소 NETWORK 흉내');
  };
  return {
    async listMine({ userId, cursor }) {
      await mockDelay();
      scenarioError();
      if (mockArchiveScenario() === 'empty') return { items: [], nextCursor: null };
      let mine = rows.filter((r) => r.user_id === userId).sort(newerFirst);
      if (cursor) {
        // real 의 or=(created_at.lt.c, and(created_at.eq.c, id.lt.i)) 와 같은 뜻
        const c = parseArchiveCursor(cursor);
        const t = timestampMicros(c.createdAt);
        mine = mine.filter((r) => {
          const tr = timestampMicros(r.created_at);
          return tr < t || (tr === t && r.id < c.id);
        });
      }
      const page = mine.slice(0, pageSize);
      const last = page.at(-1);
      return { items: page.map(toMyExperience), nextCursor: page.length === pageSize && last ? makeArchiveCursor(last) : null };
    },
    async listBrief({ userId }) {
      await mockDelay();
      scenarioError();
      if (mockArchiveScenario() === 'empty') return [];
      return rows.filter((r) => r.user_id === userId).sort(newerFirst).slice(0, EXPERIENCE_BRIEF_MAX).map(toMyExperienceBrief);
    },
    async getMine({ userId, id }) {
      await mockDelay();
      scenarioError();
      const row = rows.find((r) => r.id === id && r.user_id === userId);
      if (!row) throw new AppError('NOT_FOUND', 'mock: 내 경험 아님 또는 없음');
      return toMyExperience(row);
    },
    // 메모리에만 (새로고침하면 사라짐). 저장하면 보관소 목록 맨 위에 보인다
    async createMine({ userId, input }) {
      await mockDelay();
      scenarioError();
      const now = nowTimestamp();
      created += 1;
      const row: Row = { ...fx.myExperienceRow, ...toExperienceWrite(input), id: `exp-new-${created}`, user_id: userId, created_at: now, updated_at: now };
      rows.push(row);
      return toMyExperience(row);
    },
    // real 과 같은 규칙: id·user_id·updated_at(글자 그대로) 가 다 맞아야 1행, 아니면 VERSION_CONFLICT
    async updateMine({ userId, id, input, lastUpdatedAt }) {
      await mockDelay();
      scenarioError();
      // 화면 확인용 '한 번 충돌': 다른 기기에서 먼저 고친 것처럼 (한 번 쓰면 정상으로)
      if (mockArchiveScenario() === 'conflictOnce') {
        setMockArchiveScenario('normal');
        const j = rows.findIndex((r) => r.id === id);
        if (j >= 0) rows[j] = { ...rows[j], updated_at: nowTimestamp() };
      }
      const i = rows.findIndex((r) => r.id === id && r.user_id === userId && r.updated_at === lastUpdatedAt);
      if (i < 0) throw versionConflict();
      const next = { ...rows[i], ...toExperienceWrite(input) };
      // DB 트리거처럼 내용이 바뀐 때만 updated_at 을 새로
      rows[i] = JSON.stringify(next) === JSON.stringify(rows[i]) ? next : { ...next, updated_at: nowTimestamp() };
      return toMyExperience(rows[i]);
    },
    async setPinned({ userId, id, pinned }) {
      await mockDelay();
      scenarioError();
      const i = rows.findIndex((r) => r.id === id && r.user_id === userId);
      if (i < 0) throw new AppError('NOT_FOUND', 'mock: 내 경험 아님 또는 없음');
      rows[i] = { ...rows[i], pinned };
    },
    async deleteMine({ userId, id }) {
      await mockDelay();
      scenarioError();
      const i = rows.findIndex((r) => r.id === id && r.user_id === userId);
      if (i < 0) throw new AppError('NOT_FOUND', 'mock: 내 경험 아님 또는 없음');
      rows.splice(i, 1);
    },
  };
}
