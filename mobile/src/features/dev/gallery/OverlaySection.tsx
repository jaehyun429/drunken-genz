import { useState } from 'react';

import { BottomSheet, Button, MenuList, PopupBody, Popup, SheetPanel, Toast, useToast } from '@/components';

import { Group, LONG, noop, Row } from './Group';

const later = { label: '나중에', onPress: noop };
const items = (labels: string[]) => labels.map((label) => ({ label, onPress: noop }));

export function OverlaySection() {
  const [open, setOpen] = useState<'sheet' | 'popup' | null>(null);
  const close = () => setOpen(null);
  return (
    <>
      <Group title="열어 보기">
        <Row>
          <Button size="medium" label="시트" onPress={() => setOpen('sheet')} />
          <Button size="medium" label="확인 창" onPress={() => setOpen('popup')} />
        </Row>
        <BottomSheet visible={open === 'sheet'} onClose={close} title="기록을 이어서 쓸까요?" description="작성 중인 학습 튜터링 기록이 있어요." confirm={{ label: '이어서 쓰기', onPress: close }} cancel={{ label: '나중에', onPress: close }} />
        <Popup visible={open === 'popup'} title="기록을 그만 쓸까요?" description="저장하지 않은 내용은 사라져요." confirm={{ label: '나가기', onPress: close }} cancel={{ label: '취소', onPress: close }} />
      </Group>
      <Group title="Popup" note="피그마 105:284 · Alert / Confirm">
        <PopupBody title="기록을 저장했어요" description="내 경험에서 저장한 기록을 다시 볼 수 있어요." confirm={{ label: '확인', onPress: noop }} />
        <PopupBody title="기록을 그만 쓸까요?" description="저장하지 않은 내용은 사라져요." confirm={{ label: '나가기', onPress: noop }} cancel={{ label: '취소', onPress: noop }} />
      </Group>
      <Group title="menu-list" note="피그마 137:1915 · 줄 높이만 22 → 44">
        <Row>
          <MenuList items={items(['공개 설정', '삭제'])} />
          <MenuList items={items(['관련 경험 보기', '메모하기', '해봤어요'])} />
        </Row>
      </Group>
      <Group title="bottom-sheet" note="피그마 137:1625 · Default / blue / brown, 버튼 줄은 105:262">
        <SheetPanel icon="search" title="Title" description="Description" />
        <SheetPanel color="blue" icon="search" title="Title" description="Description" confirm={{ label: '이어서 쓰기', onPress: noop }} cancel={later} />
        <SheetPanel color="brown" title={LONG} description={LONG} confirm={{ label: '이어서 쓰기', onPress: noop }} cancel={later} />
      </Group>
    </>
  );
}

export function ToastSection() {
  const { toast, show, hide } = useToast();
  return (
    <>
      <Group title="Toast" note="피그마 105:317 · Info / Success">
        <Toast message="기록은 보관소에서 볼 수 있어요" icon="folder" />
        <Toast type="success" message="기록을 저장했어요" />
      </Group>
      <Group title="액션 · 긴 글자" note="액션은 임시 — TODO(디자인) M-16">
        <Toast message="폰에 보관했어요" action={{ label: '다시 시도', onPress: noop }} />
        <Toast message={LONG} icon="folder" />
      </Group>
      <Group title="눌러 보기" note="안내 3초 · 액션 있으면 5초">
        <Row>
          <Button size="medium" label="안내" onPress={() => show({ message: '칩은 3개까지 고를 수 있어요' })} />
          <Button size="medium" label="액션" onPress={() => show({ message: '담기를 취소할까요?', action: { label: '실행 취소', onPress: hide } })} />
        </Row>
        {toast ? <Toast {...toast} /> : null}
      </Group>
    </>
  );
}
