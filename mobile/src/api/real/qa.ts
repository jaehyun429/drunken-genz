// 카드 Q&A·신고 real — 소윤 서버 (server/app/qa, db/008~010). Claude 안 부름, Q&A 는 LLM 에 안 들어감 (POL-07)
import { api, unwrap } from '../client';
import { toCardQa, toDeletedReport, toQaCurious, toReportBody, toReportResult } from '../mappers';
import type { QaRepo, ReportRepo } from '../repositories';

const path = (qaId: string) => ({ params: { path: { qa_id: qaId } } });

export function createRealQaRepo(client = api): QaRepo {
  return {
    async ask({ experienceId, question }) {
      return toCardQa(await unwrap(client.POST('/v1/qa', { body: { experience_id: experienceId, question } })));
    },
    async edit(qaId, question) {
      return toCardQa(await unwrap(client.PATCH('/v1/qa/{qa_id}', { ...path(qaId), body: { question } })));
    },
    async remove(qaId) {
      await unwrap(client.DELETE('/v1/qa/{qa_id}', path(qaId)));
    },
    async answer(qaId, answer) {
      return toCardQa(await unwrap(client.POST('/v1/qa/{qa_id}/answer', { ...path(qaId), body: { answer } })));
    },
    async deleteAnswer(qaId) {
      return toCardQa(await unwrap(client.DELETE('/v1/qa/{qa_id}/answer', path(qaId))));
    },
    async curious(qaId, on) {
      return toQaCurious(await unwrap(on ? client.POST('/v1/qa/{qa_id}/curious', path(qaId)) : client.DELETE('/v1/qa/{qa_id}/curious', path(qaId))));
    },
    async helpful(qaId, { chip, text }) {
      await unwrap(client.POST('/v1/qa/{qa_id}/helpful', { ...path(qaId), body: { chip, text } }));
    },
  };
}

export function createRealReportRepo(client = api): ReportRepo {
  return {
    async report(input) {
      return toReportResult(await unwrap(client.POST('/v1/reports', { body: toReportBody(input) })));
    },
    async deleted(reportId) {
      return toDeletedReport(await unwrap(client.GET('/v1/reports/{report_id}', { params: { path: { report_id: reportId } } })));
    },
  };
}
