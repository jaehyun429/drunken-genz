// 3D 라이브러리는 이 파일에서만 import 한다 (SPEC 6장) — 폰용. 웹은 r3f.ts
// @react-three/fiber/native = expo-gl 캔버스 + expo-asset·expo-file-system 으로 GLB·텍스처를 읽는 polyfill (r3f 문서)
export { Canvas, useFrame, useThree } from '@react-three/fiber/native';
export * as THREE from 'three';
export { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
