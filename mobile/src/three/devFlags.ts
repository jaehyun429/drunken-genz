// 개발용: GL 실패 흉내 (12/29 폰 3D). 켜면 캔버스 안에서 에러를 던져 onUnavailable('error') → 앱이 리스트로 바뀌는지 본다
let simulate = false;

export function setSimulateGlFailure(on: boolean): void {
  if (__DEV__) simulate = on;
}

export function simulateGlFailure(): boolean {
  return __DEV__ && simulate;
}
