"""'특별한 일 없었어요' 칩은 상황이 아니라 '상황 없음' 표시다. 질문, 분석, 임베딩, 검색 재료에서 뺀다 (01/02 기획 회의, 이슈 #63)."""
from app.analysis import prompt as analysis_prompt
from app.constants import NO_SITUATION_CHIP, real_situations
from app.embedding.text import card_text
from app.questions import prompt as question_prompt
from app.questions.schemas import ExperienceInput
from app.search import match


def test_real_situations_drops_only_that_chip():
    assert real_situations([NO_SITUATION_CHIP, "시간이 부족했다"]) == ["시간이 부족했다"]
    assert real_situations(None) == [] and real_situations([NO_SITUATION_CHIP]) == []


def test_analysis_and_embedding_text_skip_the_chip():
    row = {"activity_name": "책축제 스텝", "genre": "행사 운영", "type": None, "role": "스텝", "status": "done",
           "period_start": None, "period_end": None, "place": None, "did_chips": ["안내"], "did_notes": {},
           "custom_chips": [], "conditions": {}, "situation_chips": [NO_SITUATION_CHIP], "situation_notes": {},
           "emotion_chips": [], "one_liner": None, "ai_tags": [], "log_date": "2027-01-02"}
    assert NO_SITUATION_CHIP not in analysis_prompt.experience_text(row)
    assert NO_SITUATION_CHIP not in analysis_prompt.log_text("책축제 스텝", row)
    assert NO_SITUATION_CHIP not in card_text(row)
    row["situation_chips"] = [NO_SITUATION_CHIP, "시간이 부족했다"]
    assert "시간이 부족했다" in analysis_prompt.experience_text(row) and "시간이 부족했다" in card_text(row)


def test_question_prompt_marks_situation_slot_as_answered():
    e = ExperienceInput(id="e", status="done", activity_name="책축제 스텝", genre="행사 운영", role="스텝", period_start="2026-10",
                        did_chips=["안내"], no_situation=True)
    assert "상황(gap_situation)" in question_prompt.write_more_text(e)
    e.no_situation = False
    assert "상황(gap_situation)" not in question_prompt.write_more_text(e)


def test_search_does_not_match_the_chip():
    card = {"activity_name": "책축제 스텝", "role": "스텝"}
    snap = {"genre": "행사 운영", "did_chips": ["안내"], "situation_chips": [NO_SITUATION_CHIP]}
    assert all(text != NO_SITUATION_CHIP for _, _, text in match._texts(card, snap))
