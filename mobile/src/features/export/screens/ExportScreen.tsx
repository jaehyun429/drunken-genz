// /export — 내보내기 view (EXP-DT, modal). 로직은 useExport. 디자인 오면 이 파일만 (명세는 오른쪽 미리보기 — 폰은 아래에)
import { ButtonRow, Checkbox, Chip, ChipGroup, Header, Screen, ScreenScroll, Stack, Surface, TextButton, Txt } from '@/components';


import { useExport } from '../useExport';

export function ExportScreen() {
  const a = useExport();
  return (
    <Screen edges={['top', 'bottom']}>
      <Header title="내보내기" onBack={a.close} />
      <ScreenScroll gap={4}>
        {a.loading ? <Txt>불러오는 중…</Txt> : null}
        {a.loadError ? (
          <Surface>
            <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{a.loadError}</Txt>
            <TextButton label="다시 시도" onPress={a.retryLoad} />
          </Surface>
        ) : null}
        {!a.loading && !a.loadError ? (
          <>
            <Txt variant="detailB" color="secondary">분야</Txt>
            <ChipGroup>
              <Chip label="전체" selected={!a.genre} onPress={() => a.setGenre(null)} />
              {a.genres.map((g) => (
                <Chip key={g} label={g} selected={a.genre === g} onPress={() => a.setGenre(a.genre === g ? null : g)} />
              ))}
            </ChipGroup>
            <Txt variant="detailB" color="secondary">시작한 해</Txt>
            <ChipGroup>
              <Chip label="전체" selected={!a.year} onPress={() => a.setYear(null)} />
              {a.years.map((y) => (
                <Chip key={y} label={y} selected={a.year === y} onPress={() => a.setYear(a.year === y ? null : y)} />
              ))}
            </ChipGroup>
            <Stack row justify="space-between">
              <Txt variant="detailB" color="secondary">기록 {a.pickedCount}개 고름</Txt>
              <Stack row gap={3}>
                <TextButton size="small" label="보이는 것 모두" onPress={a.pickAllShown} />
                <TextButton size="small" label="비우기" onPress={a.clearPicked} />
              </Stack>
            </Stack>
            {!a.rows.length ? <Txt color="secondary">기록이 없어요</Txt> : null}
            {a.rows.map((r) => (
              <Checkbox key={r.id} label={r.name} sub={r.sub} selected={r.picked} onPress={() => a.toggle(r.id)} />
            ))}
            <Txt variant="detailB" color="secondary">포함할 내용</Txt>
            <ChipGroup>
              {a.parts.map((p) => (
                <Chip key={p.key} label={p.ready ? p.label : `${p.label} (${p.note})`} selected={p.on} disabled={!p.ready} onPress={() => a.togglePart(p.key)} />
              ))}
            </ChipGroup>
            {a.analysisMissing ? (
              <Surface tone="blue">
                <Txt>저장된 분석이 없어요. 분석을 먼저 열어 주세요 (없으면 이 칸은 빼고 만들어요)</Txt>
                <TextButton label="분석 열기" showChevron onPress={a.openAnalysis} />
              </Surface>
            ) : null}
            {a.analysisError ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">분석 문장을 못 읽었어요: {a.analysisError}</Txt> : null}
            {a.error ? (
              <Surface>
                <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">만들지 못했어요: {a.error}</Txt>
                <Txt variant="detailM" color="secondary">아래 버튼으로 다시 시도해 주세요</Txt>
              </Surface>
            ) : null}
            <ButtonRow secondary={{ label: a.busy === 'text' ? '만드는 중…' : '텍스트로 보내기', disabled: !a.canExport, onPress: a.shareText }} primary={{ label: a.busy === 'pdf' ? '만드는 중…' : 'PDF 만들기', disabled: !a.canExport, onPress: a.makePdf }} />
            {a.preview ? (
              <Surface tone="blue">
                <Txt variant="detailB" color="secondary">미리보기</Txt>
                <Txt variant="detailM">{a.preview}</Txt>
              </Surface>
            ) : null}
          </>
        ) : null}
      </ScreenScroll>
    </Screen>
  );
}
