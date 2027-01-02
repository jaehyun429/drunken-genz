import { useState } from 'react';

import { BellButton, Header, ListHeader, TabBar, TAB_ITEMS, TextButton, type TabKey } from '@/components';

import { Group, LONG, noop, Row } from './Group';

export function HeaderSection() {
  const [tab, setTab] = useState<TabKey>('index');
  return (
    <>
      <Group title="Header" note="피그마 105:341 · Home / Detail">
        <Header type="home" title="서비스명" action={{ icon: 'bell', accessibilityLabel: '알림', onPress: noop }} />
        <Header title="경험 카드" onBack={noop} action={{ icon: 'meatball', accessibilityLabel: '메뉴', onPress: noop }} />
        <Header title={LONG} onBack={noop} right={<TextButton label="모두 읽음" onPress={noop} />} />
        <Header title="뒤로 없음" />
      </Group>
      <Group title="List-Header" note="피그마 111:1576">
        <ListHeader title="Title" description="Description" icon="search" action={{ label: 'Button', onPress: noop }} />
        <ListHeader title={LONG} description={LONG} action={{ label: '모두 보기', onPress: noop }} />
      </Group>
      <Group title="notification" note="피그마 168:10856 · 있음 / 없음">
        <Row>
          <BellButton unread onPress={noop} />
          <BellButton unread={false} onPress={noop} />
        </Row>
      </Group>
      <Group title="Navbar-bottom" note="피그마 64:3385 · 누르면 바뀜">
        <TabBar current={tab} onSelect={setTab} />
        {TAB_ITEMS.slice(1).map(({ key }) => <TabBar key={key} current={key} onSelect={noop} />)}
      </Group>
    </>
  );
}
