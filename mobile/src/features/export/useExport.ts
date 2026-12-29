// /export 내보내기 로직 (EXP-DT, 12/29 2차-a) — 모양과 분리. 서버 없음: 내 기록을 읽어 앱이 PDF(expo-print) → 공유 창(expo-sharing)
// ?ids= 로 오면 그 기록을 미리 체크 (경험 상세·⋯ 메뉴)
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as Print from 'expo-print';
import { router, useLocalSearchParams, type Href } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useMemo, useState } from 'react';
import { Platform, Share } from 'react-native';

import { errorText, repos } from '@/api';
import { queryKeys } from '@/api/queryKeys';
import { useSession } from '@/auth/session';
import { useMyExperienceBriefs } from '@/features/archive/hooks';
import type { MyExperience } from '@/models';

import { EXPORT_PARTS, exportHtml, exportText, startYear, type ExportPart } from './exportDoc';

export function useExport() {
  const { ids } = useLocalSearchParams<{ ids?: string }>();
  const { userId } = useSession();
  const qc = useQueryClient();
  const briefs = useMyExperienceBriefs();
  const [genre, setGenre] = useState<string | null>(null);
  const [year, setYear] = useState<string | null>(null);
  const [picked, setPicked] = useState<Set<string>>(() => new Set((ids ?? '').split(',').filter(Boolean)));
  const [parts, setParts] = useState<ExportPart[]>(['chips', 'text']);
  const [busy, setBusy] = useState<'pdf' | 'text' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  // 공개용 분석 문장: 저장된 분석을 DB 에서 직접 (Claude 안 부름). 그 칸을 켰을 때만 읽음
  const analysisOn = parts.includes('analysis');
  const sentence = useQuery({
    queryKey: queryKeys.analysisPublicSentence(userId ?? ''),
    queryFn: () => repos.analysis.publicSentence({ userId: userId! }),
    enabled: !!userId && analysisOn,
  });
  const extra = { analysis: analysisOn ? (sentence.data ?? null) : null };

  const all = useMemo(() => briefs.data ?? [], [briefs.data]);
  const genres = [...new Set(all.map((e) => e.genre))];
  const years = [...new Set(all.map(startYear))].sort().reverse();
  const shown = all.filter((e) => (!genre || e.genre === genre) && (!year || startYear(e) === year));
  const chosen = all.filter((e) => picked.has(e.id));

  // 고른 기록 전체 칸 (가벼운 목록엔 보강·한 줄이 없어서 하나씩 — 캐시에 있으면 그대로)
  async function load(): Promise<MyExperience[]> {
    if (!userId) return [];
    return Promise.all(
      chosen.map((e) => qc.fetchQuery({ queryKey: queryKeys.archive.detail(userId, e.id), queryFn: () => repos.archive.getMine({ userId, id: e.id }) })),
    );
  }

  async function run(kind: 'pdf' | 'text') {
    setBusy(kind);
    setError(null);
    try {
      const list = await load();
      if (kind === 'text') {
        const text = exportText(list, parts, extra);
        setPreview(text);
        await Share.share({ message: text });
        return;
      }
      setPreview(exportText(list, parts, extra));
      const html = exportHtml(list, parts, '내 경험', extra);
      if (Platform.OS === 'web') {
        await Print.printAsync({ html }); // 웹은 브라우저 인쇄 창 (PDF 로 저장)
        return;
      }
      const { uri } = await Print.printToFileAsync({ html });
      if (!(await Sharing.isAvailableAsync())) throw new Error('이 기기에서 공유 창을 열 수 없어요');
      await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: '내 경험 PDF' });
    } catch (e) {
      // EXP-DT-③ 생성 실패 → 다시 시도 (POL-22)
      setError(errorText(e));
    } finally {
      setBusy(null);
    }
  }

  const toggle = (id: string) =>
    setPicked((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return {
    loading: briefs.isPending,
    loadError: briefs.error ? errorText(briefs.error) : null,
    retryLoad: () => void briefs.refetch(),
    genres,
    years,
    genre,
    setGenre,
    year,
    setYear,
    rows: shown.map((e) => ({ id: e.id, name: e.activityName, sub: `${e.genre} · ${e.periodStart.replace('-', '.')}~`, picked: picked.has(e.id) })),
    toggle,
    pickAllShown: () => setPicked((s) => new Set([...s, ...shown.map((e) => e.id)])),
    clearPicked: () => setPicked(new Set()),
    pickedCount: chosen.length,
    parts: EXPORT_PARTS.map((p) => ({ ...p, on: parts.includes(p.key) })),
    // 분석 문장을 켰는데 저장된 분석이 없음 → 분석을 먼저 (그 칸은 빼고 만듦)
    analysisMissing: analysisOn && sentence.isSuccess && !sentence.data,
    analysisError: analysisOn && sentence.error ? errorText(sentence.error) : null,
    openAnalysis: () => router.push('/analysis' as Href),
    togglePart: (key: ExportPart) => setParts((ps) => (ps.includes(key) ? ps.filter((p) => p !== key) : [...ps, key])),
    // EXP-DT-① 기록 0개면 비활성
    canExport: chosen.length > 0 && !busy,
    busy,
    error,
    preview,
    makePdf: () => void run('pdf'),
    shareText: () => void run('text'),
    close: () => (router.canGoBack() ? router.back() : router.replace('/archive' as Href)),
  };
}
