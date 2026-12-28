// 앱 화면 카메라 계산 (SPEC 4.3). 방향·거리는 고정이고 위아래로만 움직인다
import { SCENE_CAMERA } from './tuning';

const TILT = Math.atan(SCENE_CAMERA.rise); // 거리 × rise 만큼 위에서 내려다봄
const HALF = Math.tan((SCENE_CAMERA.fov * Math.PI) / 360);

export function cameraDistance(viewHeight: number, aspect: number) {
  const { fill, minWidth } = SCENE_CAMERA;
  return Math.max(viewHeight / fill, minWidth / fill / aspect) / (2 * HALF);
}

// 점 (높이 y, 앞뒤 z) 이 화면 위에서부터 at(0~1) 자리에 오게 하는 카메라 높이
export function cameraYFor(y: number, z: number, at: number, distance: number) {
  const k = (1 - 2 * at) * HALF;
  const ahead = distance - z;
  return y - (ahead * (k * Math.cos(TILT) - Math.sin(TILT))) / (Math.cos(TILT) + k * Math.sin(TILT));
}

export const CAMERA_TILT = TILT;
