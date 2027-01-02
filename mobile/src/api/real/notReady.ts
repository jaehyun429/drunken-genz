// 서버에 아직 없는 API (소윤). 진짜 세션에서 mock 의 가짜 데이터를 보여주지 않게 — 실패로 답하고 화면은 빈 상태로 넘어간다
// TODO(재현·소윤): 카드 도움이 됐어요 = 담기 (POL-36, 팀_질문 R-08·S-12)
// TODO(소윤): GET /profiles/{id} · POST /summarize · POST /flow-summary 가 생기면 진짜 구현으로 바꾸고 이 파일은 지움
import { AppError } from '../AppError';
import type { CardHelpRepo, ProfileRepo, RecordAiRepo } from '../repositories';

export function createNotReadyProfileRepo(): ProfileRepo {
  return {
    getPublic: async () => {
      throw new AppError('NOT_FOUND', '서버 미구현 GET /profiles/{id}');
    },
  };
}

export function createNotReadyCardHelpRepo(): CardHelpRepo {
  const notReady = async (): Promise<never> => {
    throw new AppError('NOT_FOUND', '서버 미구현 카드 담기·닿은 곳');
  };
  return { ready: false, mark: notReady, cancel: notReady, reason: notReady, setReason: notReady, list: notReady, reach: notReady };
}

export function createNotReadyRecordAiRepo(): RecordAiRepo {
  const notReady = async (): Promise<never> => {
    throw new AppError('AI_UNAVAILABLE', '서버 미구현');
  };
  return { summarize: notReady, flowSummary: notReady };
}
