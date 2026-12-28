// 길게 누르기 = 선택, 가로로 끌기 = 회전, 세로로 끌기 = 높은 탑 내려다보기, 선택 중에 짧게 누르기 = 해제 (피그마 ARC-⑤, SPEC B3~B7)
import { PanResponder } from 'react-native';

import type { TowerMotion } from './motion';
import { PRESS } from './tuning';

// 화면 px 로 묻는 창구. 캔버스 안쪽이 채운다
export type Probe = { pick: (x: number, y: number) => string | null; unitsPerPixel: () => number };
type Selection = { selectedId: string | null; onSelect: (id: string | null) => void };

export function createTowerGestures(motion: TowerMotion) {
  let probe: Probe | null = null;
  let selection: Selection = { selectedId: null, onSelect: () => {} };
  let timer: ReturnType<typeof setTimeout> | undefined;
  let mode: 'press' | 'rotate' | 'scroll' | 'done' = 'done';
  let last = { dx: 0, dy: 0 };

  const longPress = (x: number, y: number) => {
    mode = 'done';
    // 떨어지는 중에는 고르지 않는다
    const id = motion.settled() ? (probe?.pick(x, y) ?? null) : null;
    if (id !== null || selection.selectedId !== null) selection.onSelect(id);
  };
  const finish = (pixelsPerSecond: number) => {
    clearTimeout(timer);
    if (mode === 'rotate') motion.endDrag(pixelsPerSecond);
    mode = 'done';
  };

  const { panHandlers } = PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderGrant: ({ nativeEvent: { locationX, locationY } }) => {
      clearTimeout(timer);
      mode = 'press';
      timer = setTimeout(() => longPress(locationX, locationY), PRESS.longMs);
    },
    onPanResponderMove: (_event, { dx, dy }) => {
      if (mode === 'press' && Math.hypot(dx, dy) > PRESS.moveSlop) {
        clearTimeout(timer);
        mode = Math.abs(dx) > Math.abs(dy) ? 'rotate' : 'scroll';
        last = { dx, dy };
        if (mode === 'rotate') motion.startDrag();
      }
      if (mode === 'rotate') motion.drag(dx - last.dx);
      if (mode === 'scroll' && selection.selectedId === null) motion.scrollBy((last.dy - dy) * (probe?.unitsPerPixel() ?? 0));
      last = { dx, dy };
    },
    onPanResponderRelease: (_event, { vx }) => {
      if (mode === 'press' && selection.selectedId !== null) selection.onSelect(null);
      finish(vx * 1000);
    },
    onPanResponderTerminate: () => finish(0),
  });

  return {
    panHandlers,
    setProbe: (next: Probe | null) => {
      probe = next;
    },
    setSelection: (next: Selection) => {
      selection = next;
    },
    cancel: () => finish(0),
  };
}
export type TowerGestures = ReturnType<typeof createTowerGestures>;
