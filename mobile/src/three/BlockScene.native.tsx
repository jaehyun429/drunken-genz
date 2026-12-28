// 폰용 3D 는 expo-gl 과 개발 빌드가 필요해서 아직 없다. 앱은 BLOCKS_SUPPORTED 가 false 면 리스트를 보여준다
import { Text } from 'react-native';

import type { BlockSceneProps } from './BlockScene.types';

export const BLOCKS_SUPPORTED: boolean = false;

export function BlockScene(_props: BlockSceneProps) {
  return <Text>3D 블록은 아직 웹에서만 볼 수 있어요</Text>;
}
