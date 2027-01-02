// 로그인 전에 누른 알림의 목적지를 기억했다가 로그인 뒤 보낸다 (ROUTING 5장 공통)
// 메모리에만 둔다 — 앱이 꺼지면 알림을 다시 누르면 된다

let pending: string | null = null;

export function rememberDestination(href: string): void {
  pending = href;
}

// 꺼내면서 지운다 (한 번만 이동)
export function takeDestination(): string | null {
  const href = pending;
  pending = null;
  return href;
}
