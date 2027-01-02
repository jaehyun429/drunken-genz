// 누르는 곳은 최소 44 (CLAUDE_DESIGN 4장). 그림이 작으면 모자란 만큼 바깥으로 넓힌다
export const TOUCH_MIN = 44;

export function touchSlop(height: number, width: number = TOUCH_MIN) {
  const y = Math.max(0, (TOUCH_MIN - height) / 2);
  const x = Math.max(0, (TOUCH_MIN - width) / 2);
  return { top: y, bottom: y, left: x, right: x };
}
