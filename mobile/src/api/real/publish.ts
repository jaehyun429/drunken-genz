// 공개 real (소윤, 서버 PUB-01). Claude 안 부름 (가림 제안은 규칙). 확정하면 DB 웹훅 → 재현 서버가 임베딩
// 응답 모양은 자동 생성 타입 (app-types, #47 재생성 12/27)
import { api, unwrap } from '../client';
import { toPublishConfirm, toPublishPreview, toPublishSettings, toPublishStatus, toUnpublish } from '../mappers';
import type { PublishRepo } from '../repositories';

export function createRealPublishRepo(client = api): PublishRepo {
  return {
    async preview(experienceId, visibility) {
      return toPublishPreview(await unwrap(client.POST('/v1/publish/preview', { body: { experience_id: experienceId, visibility } })));
    },
    // 409 PUBLISH_PREVIEW_STALE 이면 details 에 새 미리보기 (AppError 가 그대로 실어 줌)
    async confirm({ experienceId, visibility, maskDecisions, acceptQuestions, previewHash }) {
      const body = { experience_id: experienceId, visibility, mask_decisions: maskDecisions, accept_questions: acceptQuestions, preview_hash: previewHash };
      return toPublishConfirm(await unwrap(client.POST('/v1/publish/confirm', { body })));
    },
    async unpublish(experienceId) {
      return toUnpublish(await unwrap(client.POST('/v1/publish/unpublish', { body: { experience_id: experienceId } })));
    },
    async settings(experienceId, acceptQuestions) {
      return toPublishSettings(await unwrap(client.POST('/v1/publish/settings', { body: { experience_id: experienceId, accept_questions: acceptQuestions } })));
    },
    async status(experienceId) {
      return toPublishStatus(await unwrap(client.GET('/v1/publish/status/{experience_id}', { params: { path: { experience_id: experienceId } } })));
    },
  };
}
