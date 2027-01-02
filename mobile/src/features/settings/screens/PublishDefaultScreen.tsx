// /settings/publish-default — 공개 기본값 view (SET-02). 로직은 usePublishDefaultScreen
import { Header, InlineNotice, Radio, Result, Screen, ScreenScroll, Section, Txt } from '@/components';

import { usePublishDefaultScreen } from '../usePublishDefaultScreen';

export function PublishDefaultScreen() {
  const a = usePublishDefaultScreen();
  return (
    <Screen>
      <Header title="공개 기본값" onBack={a.back} />
      <ScreenScroll gap={5}>
        {a.loading ? <Txt color="secondary">불러오는 중…</Txt> : null}
        {a.loadError ? <Result type="error" title="공개 기본값을 못 불러왔어요" description={a.loadError} action={{ label: '다시 시도', onPress: a.retry }} /> : null}
        {!a.loading && !a.loadError ? (
          <>
            <Section title="앞으로 쓰는 글의 공개 범위" gap={3}>
              {a.options.map((o) => (
                <Radio key={o.label} label={o.label} sub={o.sub} selected={o.selected} disabled={o.locked} onPress={() => a.pick(o.value)} />
              ))}
            </Section>
            {a.saveError ? <Txt variant="detailM" color="error" accessibilityLiveRegion="polite">{a.saveError}</Txt> : null}
            <InlineNotice text={'이미 쓴 글은 바뀌지 않아요\n공개 범위는 각 기록에서 따로 바꿀 수 있어요'} />
          </>
        ) : null}
      </ScreenScroll>
    </Screen>
  );
}
