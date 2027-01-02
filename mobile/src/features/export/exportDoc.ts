// 내보내기 글 만들기 (EXP-DT, CLAUDE.md 12장) — 순수 함수. 나중에 PC 링크가 생기면 서버로 옮기기 쉽게 HTML 만드는 부분을 분리
// 테스트 exportDoc.test.ts
import { CONDITION_LABELS } from '@/constants/choices';
import type { MyExperience } from '@/models';

// EXP-DT-② 포함 내용. 분석 문장·도움이 된 이유는 아직 못 넣음 (아래 EXPORT_PARTS.ready)
export type ExportPart = 'chips' | 'text' | 'analysis' | 'helpful';
export const EXPORT_PARTS: { key: ExportPart; label: string; ready: boolean; note?: string }[] = [
  { key: 'chips', label: '버블 요약', ready: true },
  { key: 'text', label: '한 줄·원문', ready: true },
  // 저장된 분석의 공개용 선택 기준 문장 (DB analysis_run.criteria 직접, Claude 안 부름 — 12/29). 기록마다가 아니라 맨 위에 한 번
  { key: 'analysis', label: '공개용 분석 문장', ready: true },
  // TODO(소윤): 도움이 된 이유 — Q&A 명세 뒤 (POL-20)
  { key: 'helpful', label: '도움이 된 이유', ready: false, note: '준비 중' },
];

const STATUS = { in_progress: '진행 중', done: '끝' } as Record<string, string>;

function period(e: MyExperience): string {
  const s = e.periodStart.replace('-', '.');
  return e.periodEnd ? `${s}~${e.periodEnd.replace('-', '.')}` : `${s}~`;
}

function chipLines(e: MyExperience): [string, string][] {
  const did = [...e.didChips, ...e.customChips];
  const conditions = Object.entries(e.conditions).flatMap(([k, v]) =>
    Array.isArray(v) && v.length ? [`${(CONDITION_LABELS as Record<string, string>)[k] ?? k} ${v.filter((x) => typeof x === 'string').join('·')}`] : [],
  );
  const rows: [string, string][] = [
    ['주로 한 일', did.join(' · ')],
    ['조건', conditions.join(' / ')],
    ['상황', e.situationChips.join(' · ')],
    ['느낀 점', e.emotionChips.join(' · ')],
  ];
  return rows.filter(([, v]) => v);
}

function textLines(e: MyExperience): [string, string][] {
  const notes = { ...e.didNotes, ...e.situationNotes };
  const rows: [string, string][] = Object.entries(notes).map(([chip, note]) => [chip, note]);
  if (e.oneLiner) rows.push(['한 줄', e.oneLiner]);
  return rows;
}

function header(e: MyExperience): string {
  return [e.genre, e.type, e.role, period(e), e.place, STATUS[e.status]].filter(Boolean).join(' · ');
}

// 텍스트 (공유 창으로 복사·보내기)
// extra.analysis = 저장된 공개용 문장 (없으면 넣지 않음)
export type ExportExtra = { analysis?: string | null };

export function exportText(list: MyExperience[], parts: ExportPart[], extra: ExportExtra = {}): string {
  const head = parts.includes('analysis') && extra.analysis ? `[나의 선택 기준] ${extra.analysis}\n\n` : '';
  return head + list
    .map((e) => {
      const lines = [`■ ${e.activityName}`, header(e)];
      if (parts.includes('chips')) lines.push(...chipLines(e).map(([k, v]) => `- ${k}: ${v}`));
      if (parts.includes('text')) lines.push(...textLines(e).map(([k, v]) => `- ${k}: ${v}`));
      return lines.join('\n');
    })
    .join('\n\n');
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// PDF 용 HTML (expo-print). 색·글꼴은 디자인 전이라 회색조
export function exportHtml(list: MyExperience[], parts: ExportPart[], title = '내 경험', extra: ExportExtra = {}): string {
  const head = parts.includes('analysis') && extra.analysis ? `<p class="analysis"><b>나의 선택 기준</b> ${esc(extra.analysis)}</p>` : '';
  const rows = (pairs: [string, string][]) => pairs.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('');
  const body = list
    .map((e) => {
      const sections = [
        parts.includes('chips') ? rows(chipLines(e)) : '',
        parts.includes('text') ? rows(textLines(e)) : '',
      ].join('');
      return `<section><h2>${esc(e.activityName)}</h2><p class="meta">${esc(header(e))}</p>${sections ? `<table>${sections}</table>` : ''}</section>`;
    })
    .join('');
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)}</title><style>
body{font-family:-apple-system,'Apple SD Gothic Neo','Noto Sans KR',sans-serif;color:#1e1e1e;padding:24px;}
h1{font-size:22px;margin:0 0 16px;}h2{font-size:17px;margin:0 0 4px;}.meta{color:#666;font-size:12px;margin:0 0 8px;}
  .analysis{background:#f2f2f2;padding:10px 12px;border-radius:6px;font-size:14px;margin:0 0 12px;}
section{border-top:1px solid #ccc;padding:12px 0;page-break-inside:avoid;}table{border-collapse:collapse;width:100%;font-size:13px;}
th{text-align:left;color:#555;width:90px;vertical-align:top;padding:3px 8px 3px 0;font-weight:600;}td{padding:3px 0;}
</style></head><body><h1>${esc(title)} (${list.length}개)</h1>${head}${body}</body></html>`;
}

// EXP-DT-① 기간 필터: 시작한 해
export const startYear = (e: Pick<MyExperience, 'periodStart'>) => e.periodStart.slice(0, 4);
