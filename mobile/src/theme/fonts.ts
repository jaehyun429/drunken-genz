// SUIT 글꼴 불러오기 (ROADMAP P3-T2). 원본: github.com/sun-typeface/SUIT v2.0.5 fonts/static/ttf, 라이선스 OFL 1.1 (assets/fonts/OFL.txt)
// 굵기마다 파일 하나 — 굵기는 fontWeight 가 아니라 fontFamily 로 고른다 (typography 토큰이 이미 그렇게 줌)
// 이름은 scripts/gen-tokens.js FONT_FILES 와 같아야 함 (fonts.test.ts 가 확인)
import { useFonts } from 'expo-font';

export const FONT_SOURCES = {
  'SUIT-Medium': require('../../assets/fonts/SUIT-Medium.ttf'),
  'SUIT-Bold': require('../../assets/fonts/SUIT-Bold.ttf'),
};

// 다 불러왔거나 실패했으면 true. 실패해도 앱은 기본 글꼴로 뜬다
export function useAppFonts(): boolean {
  const [loaded, error] = useFonts(FONT_SOURCES);
  if (__DEV__ && error) console.warn('[글꼴] SUIT 를 못 불러와서 기본 글꼴로 보여줌', error);
  return loaded || error !== null;
}
