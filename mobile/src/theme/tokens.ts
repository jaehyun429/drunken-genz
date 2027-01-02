// ⚠️ 자동 생성 파일 — 손으로 고치지 않는다. 고칠 땐 피그마 변수 JSON 을 새로 받아 npm run tokens:gen
// 원본: design/tokens/figma-variables_v1.json · 만드는 곳: scripts/gen-tokens.js
// 화면·부품은 이 파일 대신 @/theme 에서 가져온다. primitive(원재료)보다 token(용도)을 먼저 쓴다
// TODO(디자인): 간격이 두 곳에서 다름 — 임시로 Primitives 를 씀 (팀_질문 M-07)
//   spacing-6: Primitives 24 / Service System 없음
//   spacing-7: Primitives 28 / Service System 32

export const primitive = {
  color: {
    blue: {
      100: '#E1EBF8',
      200: '#A2B9DC',
      300: '#6184BD',
      400: '#485F84',
    },
    neutral: {
      0: '#FFFFFF',
      100: '#F8F8F8',
      200: '#E4E4E4',
      300: '#BDBDBD',
      400: '#A4A4A4',
      500: '#8A8A8A',
      600: '#222222',
    },
    yellow: {
      100: '#F9D18B',
      200: '#F0AA4E',
      300: '#C2893F',
    },
    purple: {
      100: '#D9C5FF',
      200: '#9F4EF0',
      300: '#8A38F5',
    },
    red: {
      100: '#ECB2AB',
      200: '#F06F61',
      300: '#C15043',
      400: '#943E34',
    },
    brown: {
      0: '#E1CAB3',
      100: '#C9B8A7',
      200: '#A38672',
      300: '#756052',
    },
  },
  spacing: {
    1: 4,
    2: 8,
    3: 12,
    4: 16,
    5: 20,
    6: 24,
    7: 28,
    half: 2,
  },
  radius: {
    1: 8,
    2: 12,
    3: 20,
    full: 100,
  },
} as const;

export const token = {
  surface: {
    primary: '#F8F8F8',
  },
  border: {
    default: {
      color: '#BDBDBD',
      weight: 1,
    },
    brand: {
      color: '#6184BD',
      weight: 1.5,
    },
  },
  text: {
    primary: '#222222',
    secondary: '#8A8A8A',
    contrast: '#F8F8F8',
    brand: '#6184BD',
  },
  icon: {
    primary: '#222222',
    secondary: '#8A8A8A',
    contrast: '#F8F8F8',
    brand: '#6184BD',
  },
  button: {
    primary: '#6184BD',
    primaryPressed: '#485F84',
    secondary: '#FFFFFF',
    secondaryPressed: '#E4E4E4',
    accent: '#C15043',
    accentPressed: '#943E34',
  },
  field: {
    background: '#F8F8F8',
    backgroundFocused: '#E1EBF8',
  },
  toast: {
    background: '#8A8A8A',
    backgroundBlue: '#6184BD',
  },
  menu: {
    item: {
      backgroundColor: '#F8F8F8',
    },
  },
  card: {
    background: '#F8F8F8',
  },
  blockModal: {
    background: '#F8F8F8',
  },
} as const;

export const typography = {
  textFont: {
    heading1B: {
      fontFamily: 'SUIT-Bold',
      fontSize: 32,
      lineHeight: 38,
      letterSpacing: 0,
    },
    heading2B: {
      fontFamily: 'SUIT-Bold',
      fontSize: 28,
      lineHeight: 34,
      letterSpacing: 0,
    },
    heading3B: {
      fontFamily: 'SUIT-Bold',
      fontSize: 22,
      lineHeight: 26,
      letterSpacing: 0,
    },
    heading3M: {
      fontFamily: 'SUIT-Medium',
      fontSize: 22,
      lineHeight: 26,
      letterSpacing: 0,
    },
    heading4B: {
      fontFamily: 'SUIT-Bold',
      fontSize: 18,
      lineHeight: 22,
      letterSpacing: 0,
    },
    heading4M: {
      fontFamily: 'SUIT-Medium',
      fontSize: 18,
      lineHeight: 22,
      letterSpacing: 0,
    },
    bodyB: {
      fontFamily: 'SUIT-Bold',
      fontSize: 14,
      lineHeight: 18,
      letterSpacing: 0,
    },
    bodyM: {
      fontFamily: 'SUIT-Medium',
      fontSize: 14,
      lineHeight: 18,
      letterSpacing: 0,
    },
    detailB: {
      fontFamily: 'SUIT-Bold',
      fontSize: 12,
      lineHeight: 14,
      letterSpacing: 0,
    },
    detailM: {
      fontFamily: 'SUIT-Medium',
      fontSize: 12,
      lineHeight: 14,
      letterSpacing: 0,
    },
  },
  buttonFont: {
    large: {
      fontFamily: 'SUIT-Bold',
      fontSize: 16,
      lineHeight: 20,
      letterSpacing: 0,
    },
    medium: {
      fontFamily: 'SUIT-Bold',
      fontSize: 14,
      lineHeight: 18,
      letterSpacing: 0,
    },
    small: {
      fontFamily: 'SUIT-Bold',
      fontSize: 12,
      lineHeight: 14,
      letterSpacing: 0,
    },
    tiny: {
      fontFamily: 'SUIT-Bold',
      fontSize: 10,
      lineHeight: 12,
      letterSpacing: 0,
    },
  },
} as const;

export const effect = {
  scrollBlur: {
    blurRadius: 18.7,
  },
  elevation: {
    100: {
      boxShadow: [
        {
          offsetX: 0,
          offsetY: 1,
          blurRadius: 3,
          spreadDistance: 0,
          color: 'rgba(0, 0, 0, 0.15)',
        },
        {
          offsetX: 0,
          offsetY: 1,
          blurRadius: 2,
          spreadDistance: 0,
          color: 'rgba(0, 0, 0, 0.3)',
        },
      ],
    },
    200: {
      boxShadow: [
        {
          offsetX: 0,
          offsetY: 1,
          blurRadius: 3,
          spreadDistance: 0,
          color: 'rgba(0, 0, 0, 0.3)',
        },
        {
          offsetX: 0,
          offsetY: 4,
          blurRadius: 8,
          spreadDistance: 0,
          color: 'rgba(0, 0, 0, 0.15)',
        },
      ],
    },
  },
} as const;
