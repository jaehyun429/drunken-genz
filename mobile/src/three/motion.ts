// 탑의 움직임 — 낙하·자동 회전·드래그·선택하면 벌어지기 (SPEC 2장 B1~B9, 피그마 ARC-⑤)
// three·React 를 모른다. step(초) 을 부르면 블록마다 지금 자리를 계산해 둔다
import type { PlacedBlock } from './display';
import { MOTION, SCENE_CAMERA } from './tuning';

export type Piece = {
  key: string;
  block: PlacedBlock;
  // 탑 안에서의 자리 (회전 전). 목표(block.position)로 부드럽게 따라간다
  x: number;
  y: number;
  lift: number; // 선택 때문에 올라간 높이
  pop: number; // 카메라 쪽으로 나온 거리
  age: number; // 떨어지기 시작한 뒤 지난 시간. 음수면 아직 안 보임
};
export type PieceTransform = { x: number; y: number; z: number; rotationY: number; scaleXZ: number; scaleY: number };

const FALLEN = MOTION.fall + MOTION.squash;
const follow = (from: number, to: number, speed: number, dt: number) => to + (from - to) * Math.exp(-speed * dt);

export function createTowerMotion() {
  let pieces: Piece[] = [];
  let selectedId: string | null = null;
  let angle = 0;
  let speed = 0;
  let dragging = false;
  let height = 0;
  let scroll = 0; // 맨 위에서 아래로 내려다본 거리

  // 아래 블록부터 차례로
  function drop(targets: Piece[]) {
    const order = [...targets].sort((a, b) => a.block.position[1] - b.block.position[1] || a.block.position[0] - b.block.position[0]);
    const gap = Math.min(MOTION.stagger, MOTION.maxDropSpread / Math.max(1, order.length));
    order.forEach((piece, i) => {
      piece.age = -i * gap;
      [piece.x, piece.y] = piece.block.position;
      piece.lift = piece.pop = 0;
    });
  }
  const settled = () => pieces.every((piece) => piece.age >= FALLEN);
  const maxScroll = () => Math.max(0, height - SCENE_CAMERA.viewHeight);

  return {
    // 처음이면 전부 떨어지고, 그 뒤엔 새 블록과 지붕만 떨어지고 나머지는 새 자리로 옮겨 간다 (B9)
    setBlocks(blocks: PlacedBlock[], towerHeight: number) {
      const before = new Map(pieces.map((piece) => [piece.key, piece]));
      const added: Piece[] = [];
      pieces = blocks.map((block) => {
        const key = block.id ?? 'roof';
        const old = before.get(key);
        if (old) return { ...old, block };
        const piece: Piece = { key, block, x: block.position[0], y: block.position[1], lift: 0, pop: 0, age: 0 };
        added.push(piece);
        return piece;
      });
      height = towerHeight;
      scroll = Math.min(scroll, maxScroll());
      if (added.length) drop([...added, ...pieces.filter((piece) => piece.key === 'roof' && !added.includes(piece))]);
    },
    replay() {
      angle = speed = scroll = 0;
      drop(pieces);
    },
    select(id: string | null) {
      selectedId = id;
    },
    startDrag() {
      dragging = true;
      speed = 0;
    },
    drag(dxPixels: number) {
      angle += dxPixels * MOTION.dragSpeed;
    },
    // 놓을 때의 빠르기(px/s)에서 자동 회전 속도로 돌아간다 (B3)
    endDrag(pixelsPerSecond: number) {
      dragging = false;
      speed = Math.max(-8, Math.min(8, pixelsPerSecond * MOTION.dragSpeed));
    },
    scrollBy(distance: number) {
      scroll = Math.max(0, Math.min(maxScroll(), scroll + distance));
    },
    step(dt: number) {
      if (!dragging) {
        // 떨어지는 중·선택 중에는 멈춘다
        const target = selectedId === null && settled() ? MOTION.autoSpeed : 0;
        speed = follow(speed, target, selectedId === null ? 2 : 10, dt);
        angle += speed * dt;
      }
      const chosen = pieces.find((piece) => piece.key === selectedId);
      for (const piece of pieces) {
        piece.age += dt;
        const above = chosen ? piece.block.position[1] - chosen.block.position[1] : -1;
        // 선택 블록은 GAP, 그 위는 2×GAP, 옆·아래는 그대로 (B4)
        const lift = piece === chosen ? MOTION.gap : above > 0.01 ? MOTION.gap * 2 : 0;
        piece.lift = follow(piece.lift, lift, MOTION.damping, dt);
        piece.pop = follow(piece.pop, piece === chosen ? MOTION.pop : 0, MOTION.damping, dt);
        piece.x = follow(piece.x, piece.block.position[0], MOTION.damping, dt);
        piece.y = follow(piece.y, piece.block.position[1], MOTION.damping, dt);
      }
    },
    transform(piece: Piece): PieceTransform {
      const { fall, squash, dropHeight } = MOTION;
      const visible = piece.age >= 0;
      const falling = Math.min(1, Math.max(0, piece.age / fall));
      const landing = piece.age - fall;
      const squeeze = landing > 0 && landing < squash ? 0.13 * Math.sin((landing / squash) * Math.PI) : 0;
      return {
        x: piece.x * Math.cos(angle),
        y: piece.y + piece.lift + dropHeight * (1 - falling * falling),
        z: -piece.x * Math.sin(angle) + piece.pop,
        rotationY: angle + piece.block.rotation[1],
        scaleXZ: visible ? 1 + squeeze / 2 : 0,
        scaleY: visible ? (falling < 1 ? 1.12 : 1 - squeeze) : 0,
      };
    },
    pieces: () => pieces,
    settled,
    selected: () => pieces.find((piece) => piece.key === selectedId) ?? null,
    // 카메라가 봐야 할 탑의 가운데 높이. 높은 탑은 위에서부터
    viewCenter: () => height > SCENE_CAMERA.viewHeight ? height - scroll - SCENE_CAMERA.viewHeight / 2 : height / 2,
    viewHeight: () => Math.min(height, SCENE_CAMERA.viewHeight),
  };
}
export type TowerMotion = ReturnType<typeof createTowerMotion>;
