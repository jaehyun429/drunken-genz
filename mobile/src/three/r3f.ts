// 3D 라이브러리는 이 파일에서만 import 한다 (SPEC 6장). 다른 3D 코드는 여기서 가져다 쓴다
// 웹용. 폰은 r3f.native.ts (12/29 expo-gl 개발 빌드)
export { Canvas, useFrame, useThree } from '@react-three/fiber';
export * as THREE from 'three';
export { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
