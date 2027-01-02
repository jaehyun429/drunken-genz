"""알림 만들기와 푸시 내보내기 (CLAUDE.local.md 9장, API 명세 1.4·3장, 이슈 #18). 모든 DB 접근은 여기.
   앱은 notification 을 Supabase 에서 직접 읽는다. 서버는 행을 만들고 푸시를 보낸다.
   행은 두 군데서 생긴다: DB 트리거(Q&A)와 FastAPI(관련 경험, 리마인드). 어디서 생겼든 푸시는 dispatch_pending 이 본다."""
from __future__ import annotations
import logging
import uuid
from datetime import datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo

import asyncpg

from .. import db
from ..constants import (NOTIFICATION_CATEGORIES, NOTIFICATION_KEEP_DAYS, PUSH_ANDROID_CHANNELS, PUSH_BATCH, PUSH_FIXED_HOUR,
                         PUSH_MAX_AGE_H, RELATED_NOTIFY_HOUR, REMINDER_LATE_MAX_MIN, REMINDER_WEEK_START, TZ)
from . import push, text

log = logging.getLogger("notify")
KST = ZoneInfo(TZ)


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _hhmm(s: str) -> time:
    h, m = s.split(":")[:2]
    return time(int(h), int(m))


CATEGORY_OF = {t: cat for cat, ts in NOTIFICATION_CATEGORIES.items() for t in ts}


def type_on(types, type_: str) -> bool:
    """이 종류의 알림을 받는 설정인가. 분류(6가지)를 껐거나, 예전 방식으로 그 종류를 꺼 뒀으면 False. 없는 키는 켬."""
    types = types if isinstance(types, dict) else {}
    return types.get(CATEGORY_OF.get(type_, type_)) is not False and types.get(type_) is not False


def push_due(type_: str, created_at: datetime) -> datetime:
    """이 알림의 푸시가 나갈 시각. 대부분은 생긴 즉시. PUSH_FIXED_HOUR 에 있는 종류는 그 뒤 처음 오는 정해진 시각 (한국 시간)."""
    hour = PUSH_FIXED_HOUR.get(type_)
    if hour is None:
        return created_at
    local = created_at.astimezone(KST)
    due = local.replace(hour=hour, minute=0, second=0, microsecond=0)
    return due if due >= local else due + timedelta(days=1)


def group_key(type_: str, experience_id, now: datetime | None = None) -> str:
    """묶음 키 `종류:경험id:한국날짜`. 같은 종류·같은 경험·같은 날이면 한 행으로 묶인다."""
    day = (now or _now()).astimezone(KST).strftime("%Y-%m-%d")
    return f"{type_}:{experience_id}:{day}"


async def add(conn: asyncpg.Connection, user_id: uuid.UUID, type_: str, payload: dict,
              grouped_key: str | None = None, bump: bool = True) -> uuid.UUID:
    """알림 한 건. 묶음 키가 같으면 count 만 올린다 (bump=False 면 이미 있을 때 그대로 둔다).
       푸시는 여기서 보내지 않는다. dispatch_pending 이 방해 금지와 설정을 보고 보낸다.
       차단한 사람의 활동으로 생기는 알림인지는 부르는 쪽이 먼저 거른다."""
    return await conn.fetchval("select notification_add($1, $2, $3::jsonb, $4, $5)", user_id, type_, payload, grouped_key, bump)


# ---------- 푸시 내보내기 ----------

async def dispatch_pending(now: datetime | None = None) -> dict:
    """아직 푸시 여부를 정하지 않은 알림을 본다. 1분마다 돈다.
       - 한 건씩 보낸다. 묶음 행은 처음 만들어질 때 한 번만 여기 걸리므로 "첫 건만 푸시"가 된다
       - 정해진 시각에 보내는 종류(내 경험이 닿은 곳 = 저녁 6시)는 그 시각까지 건드리지 않는다. 알림함에는 이미 쌓여 있다
       - 푸시를 전체로 껐거나 그 분류를 껐거나 등록된 기기가 없으면 보내지 않고 본 것으로만 표시한다
       - 방해 금지 시간은 없다 (11/24 회의). notification_setting.quiet_start·quiet_end 는 읽지 않는다
       돌려주는 것: {"sent": 보낸 메시지 수, "checked": 처리한 알림 수, "held": 정해진 시각까지 미룬 알림 수}"""
    now = now or _now()
    out = {"sent": 0, "checked": 0, "held": 0}
    async with db.pool().acquire() as conn, conn.transaction():
        # 서버가 여러 대여도 같은 알림을 두 번 보내지 않게 잠그고 가져온다
        rows = await conn.fetch(
            "select id, user_id, type, payload, count, created_at from notification "
            "where push_checked_at is null order by created_at limit $1 for update skip locked", PUSH_BATCH)
        by_user: dict[uuid.UUID, list[asyncpg.Record]] = {}
        for r in rows:
            if r["type"] in PUSH_FIXED_HOUR and push_due(r["type"], r["created_at"]) > now:
                out["held"] += 1
            else:
                by_user.setdefault(r["user_id"], []).append(r)
        for user_id, mine in by_user.items():
            res = await _dispatch_user(conn, user_id, mine, now)
            for k in ("sent", "checked"):
                out[k] += res[k]
    if out["checked"] or out["sent"]:
        log.info("푸시: 메시지 %d개, 알림 %d건 처리, %d건은 정해진 시각까지 미룸", out["sent"], out["checked"], out["held"])
    return out


async def _dispatch_user(conn: asyncpg.Connection, user_id: uuid.UUID, rows: list, now: datetime) -> dict:
    st = await conn.fetchrow("select push_enabled, types from notification_setting where user_id = $1", user_id)
    enabled = st["push_enabled"] if st else True
    types = st["types"] if st else None

    # TODO(기획): 분류를 끈 알림을 알림함에도 안 쌓을지. 지금은 푸시만 안 보낸다 (리마인드만 알림함에도 안 만든다)
    # 오래 밀린 것은 이제 와서 보내지 않는다. 정해진 시각 푸시는 그 시각부터 센다
    fresh = [r for r in rows if push_due(r["type"], r["created_at"]) >= now - timedelta(hours=PUSH_MAX_AGE_H)]
    wanted = [r for r in fresh if enabled and type_on(types, r["type"])]
    tokens = [d["token"] for d in await conn.fetch("select token from push_device where user_id = $1", user_id)] if wanted else []
    messages = []
    for r in wanted:
        nid = str(r["id"])
        msg = {"body": text.body(r["type"], r["count"], await _activity_name(conn, user_id, r["payload"]), r["payload"]),
               "data": {"notification_id": nid, "type": r["type"], "payload": r["payload"]}, "sound": "default",
               # 같은 알림을 다시 보내면 휴대폰에 떠 있는 것을 바꿔 끼운다 (iOS collapseId, 안드로이드 tag). 지금은 한 번만 보낸다
               "collapseId": nid, "tag": nid}
        if PUSH_ANDROID_CHANNELS:
            msg["channelId"] = CATEGORY_OF.get(r["type"], "default")
        messages += [{"to": t, **msg} for t in tokens]

    sent = 0
    if messages:
        try:
            tickets = await push.send(messages)
        except push.PushError as err:
            log.warning("Expo 전송 실패 (%s). 다음 차례에 다시 본다", err)
            return {"sent": 0, "checked": 0}
        dead = push.dead_tokens(messages, tickets)
        if dead:
            await conn.execute("delete from push_device where user_id = $1 and token = any($2::text[])", user_id, dead)
        sent = len(messages)
    pushed = [r["id"] for r in wanted] if messages else []
    await conn.execute("update notification set push_checked_at = $2 where id = any($1::uuid[])", [r["id"] for r in rows], now)
    if pushed:
        await conn.execute("update notification set pushed_at = $2 where id = any($1::uuid[])", pushed, now)
    return {"sent": sent, "checked": len(rows)}


async def _activity_name(conn: asyncpg.Connection, user_id: uuid.UUID, payload) -> str | None:
    """문구에 넣을 활동 이름. 받는 사람 본인의 경험일 때만 (남의 활동 이름을 푸시에 싣지 않는다)."""
    eid = (payload or {}).get("experience_id") if isinstance(payload, dict) else None
    try:
        eid = uuid.UUID(str(eid)) if eid else None
    except ValueError:
        eid = None
    if eid is None:
        return None
    return await conn.fetchval("select activity_name from experience where id = $1 and user_id = $2", eid, user_id)


# ---------- 새 관련 경험 알림 (하루 한 번 오전 9시) ----------

async def daily_related(now: datetime | None = None) -> int:
    """관련 경험이 새로 붙은 질문(related_new)을 사용자별로 모아 related_found 알림 하나를 만든다 (지은 11/14). 만든 알림 수 반환.
       - 1분마다 불리지만 한국 시간 9시대에만 일하고, 오늘 이미 받은 사람은 건너뛴다. 9시 뒤에 붙은 것은 다음 날 아침에 간다
       - count = 새로 붙은 경험 수. 경험 하나가 질문 여러 개에 맞아도 한 번만 센다
       - 지금 볼 수 없는 카드(비공개·삭제·차단)와 내 경험은 세지 않는다. 그래서 0개가 되면 알림을 만들지 않는다
       - 한 번 알린 질문은 related_notified_at 으로 표시해서 사용자가 안 열어 봐도 다시 알리지 않는다"""
    now = now or _now()
    if now.astimezone(KST).hour != RELATED_NOTIFY_HOUR:
        return 0
    key = group_key("related_found", "all", now)
    made = 0
    async with db.pool().acquire() as conn, conn.transaction():
        rows = await conn.fetch(
            "select q.user_id, array_agg(distinct q.id) as question_ids, count(distinct p.experience_id) as n "
            "from question q "
            "join related_cache c on c.question_id = q.id and c.filter = 'all' "
            "cross join lateral jsonb_array_elements(c.items) it "
            "join experience_public p on p.experience_id::text = it->>'experience_id' "
            "where q.related_new and q.related_notified_at is null and p.user_id <> q.user_id "
            "  and not exists (select 1 from block b where (b.user_id = q.user_id and b.blocked_id = p.user_id) "
            "                                         or (b.user_id = p.user_id and b.blocked_id = q.user_id)) "
            "  and not exists (select 1 from notification n where n.user_id = q.user_id and n.grouped_key = $1) "
            "group by q.user_id", key)
        for r in rows:
            qids = list(r["question_ids"])
            nid = await add(conn, r["user_id"], "related_found", {"question_ids": [str(q) for q in qids]}, key, bump=False)
            await conn.execute("update notification set count = $2 where id = $1", nid, r["n"])
            await conn.execute("update question set related_notified_at = $2 where id = any($1::uuid[])", qids, now)
            made += 1
    if made:
        log.info("새 관련 경험 알림 %d건", made)
    return made


async def daily_saved_activity(now: datetime | None = None) -> int:
    """담아 둔 활동(알림 켬)에 새 공개 경험이 생겼으면 activity_new 알림을 만든다 (ACT-01a). 만든 알림 수 반환.
       daily_related 와 같이 한국 시간 9시대에만 일한다. 마지막으로 알린 뒤(없으면 담은 뒤)에 공개된 카드만 센다.
       내 카드, 차단 관계인 사람의 카드는 세지 않는다. saved_activity 는 db/012 라 없는 DB 에서는 아무것도 안 한다."""
    now = now or _now()
    if now.astimezone(KST).hour != RELATED_NOTIFY_HOUR:
        return 0
    made = 0
    async with db.pool().acquire() as conn:
        if not await conn.fetchval("select to_regclass('saved_activity') is not null"):
            return 0
        async with conn.transaction():
            rows = await conn.fetch(
                "select s.user_id, s.activity_id, a.name, count(*) as n "
                "from saved_activity s join official_activity a on a.id = s.activity_id and a.status = 'verified' "
                "join experience_public p on p.published_snapshot->'official_activity'->>'id' = s.activity_id::text "
                "where s.notify and p.user_id <> s.user_id and p.published_at > coalesce(s.notified_at, s.created_at) "
                "  and p.published_at <= $1 "
                "  and not exists (select 1 from block b where (b.user_id = s.user_id and b.blocked_id = p.user_id) "
                "                                         or (b.user_id = p.user_id and b.blocked_id = s.user_id)) "
                "group by s.user_id, s.activity_id, a.name", now)
            for r in rows:
                nid = await add(conn, r["user_id"], "activity_new",
                                {"activity_id": str(r["activity_id"]), "activity_name": r["name"]},
                                group_key("activity_new", r["activity_id"], now), bump=False)
                await conn.execute("update notification set count = $2 where id = $1", nid, r["n"])
                await conn.execute("update saved_activity set notified_at = $3 where user_id = $1 and activity_id = $2",
                                   r["user_id"], r["activity_id"], now)
                made += 1
    if made:
        log.info("담은 활동 새 경험 알림 %d건", made)
    return made


# ---------- 내 경험이 닿은 곳 (도움이 됐어요 = 담기) ----------

async def sync_saved(conn: asyncpg.Connection, owner: uuid.UUID, now: datetime | None = None) -> None:
    """카드 주인의 saved 알림을 지금 상태에 맞춘다 (POL-36, 01/01 지은). 누가 '도움이 됐어요'를 누르거나 취소할 때마다 부른다.
       한 행 = 저녁 6시부터 다음 6시까지. count = 그동안 누르고 아직 취소하지 않은 사람 수 (차단 관계는 뺌).
       행은 처음 누른 때 생기고 푸시는 그 뒤 처음 오는 18시에 나간다 (push_due). 0명이 되면 아직 안 보낸 행은 지운다."""
    now = now or _now()
    due = push_due("saved", now)
    key = f"saved:all:{due.astimezone(KST).strftime('%Y-%m-%d')}"
    n = await conn.fetchval(
        "select count(distinct r.user_id) from reaction r join experience e on e.id = r.experience_id "
        "where e.user_id = $1 and r.helped_at > $2 and r.helped_at <= $3 and not exists ("
        " select 1 from block b where (b.user_id = $1 and b.blocked_id = r.user_id) or (b.user_id = r.user_id and b.blocked_id = $1))",
        owner, due - timedelta(days=1), due)
    if n:
        nid = await add(conn, owner, "saved", {}, key, bump=False)
        await conn.execute("update notification set read = (read and count >= $2), count = $2 where id = $1", nid, n)
    else:
        await conn.execute("delete from notification where user_id = $1 and grouped_key = $2 and pushed_at is null", owner, key)


# ---------- 리마인드 ----------

def reminder_due(cfg, now: datetime) -> datetime | None:
    """설정 한 개 {"days": [1,3,5], "time": "21:00"} 가 지금 보낼 차례면 그 예정 시각, 아니면 None.
       요일은 0=일 1=월 … 6=토. 7 도 일요일로 받는다 (앱이 어느 쪽으로 세든 맞게). 시간은 한국 시간.
       예정 시각부터 REMINDER_LATE_MAX_MIN 분 안에만 보낸다. 자정을 넘긴 경우를 위해 어제 것도 본다."""
    try:
        days = {int(d) % 7 for d in cfg["days"]}
        at = _hhmm(str(cfg["time"]))
    except (KeyError, TypeError, ValueError, IndexError):
        return None
    local = now.astimezone(KST)
    for day in (local.date(), local.date() - timedelta(days=1)):
        due = datetime.combine(day, at, tzinfo=KST)
        if day.isoweekday() % 7 in days and due <= local < due + timedelta(minutes=REMINDER_LATE_MAX_MIN):
            return due
    return None


async def reminders(now: datetime | None = None) -> int:
    """진행 중 활동 리마인드. 사용자가 활동마다 고른 요일·시간(notification_setting.reminders)에 알림 한 건. 만든 수 반환.
       - 사용자가 직접 고른 활동만. 자동으로 켜지 않는다 (기본 요일·시각을 채워 보여 주는 것은 앱, REC-07a-④)
       - 활동이 끝났거나 지워졌으면 보내지 않는다. 설정에 남은 키는 건드리지 않는다 (앱이 쓰는 칸)
       - 리마인드 분류를 껐으면 알림함에도 만들지 않는다. 활동별 설정은 그대로 남는다 (11/24)
       - 그 주에 이미 회차 기록을 남긴 활동은 건너뛴다 (11/24). 주는 REMINDER_WEEK_START 요일부터 TODO(기획)
       - 활동·날짜당 한 번 (묶음 키). 푸시는 dispatch_pending 이 보낸다"""
    now = now or _now()
    today = now.astimezone(KST).date()
    week_start = today - timedelta(days=(today.weekday() - REMINDER_WEEK_START) % 7)
    made = 0
    async with db.pool().acquire() as conn:
        rows = await conn.fetch(
            "select s.user_id, e.id as experience_id, r.value as cfg "
            "from notification_setting s cross join lateral jsonb_each(s.reminders) r "
            "join experience e on e.id::text = r.key and e.user_id = s.user_id and e.status = 'in_progress' "
            "where jsonb_typeof(s.reminders) = 'object' and coalesce(s.types->>'reminder', 'true') <> 'false' "
            "  and not exists (select 1 from experience_log l where l.experience_id = e.id and l.log_date between $1 and $2)",
            week_start, today)
        for r in rows:
            due = reminder_due(r["cfg"], now)
            if due is None:
                continue
            key = group_key("reminder", r["experience_id"], due)
            if await conn.fetchval("select 1 from notification where user_id = $1 and grouped_key = $2", r["user_id"], key):
                continue
            await add(conn, r["user_id"], "reminder", {"experience_id": str(r["experience_id"])}, key, bump=False)
            made += 1
    if made:
        log.info("리마인드 알림 %d건", made)
    return made


# ---------- 정리 ----------

async def lift_expired_restrictions() -> int:
    """글쓰기 제한 7일이 끝난 사람의 제한을 풀고 '다시 쓸 수 있어요' 알림을 만든다 (POL-16, 소윤 12/27 요청).
       푸는 것은 qa.service._check_write 와 같다 (0회부터 다시). 그쪽이 먼저 풀면(끝난 뒤 1분 안에 글을 쓴 경우) 알림은 안 간다.
       write_restriction 은 소윤 테이블(010)이라 없는 DB 에서는 아무것도 안 한다."""
    async with db.pool().acquire() as conn:
        if not await conn.fetchval("select to_regclass('write_restriction') is not null"):
            return 0
        async with conn.transaction():
            users = await conn.fetch(
                "update write_restriction set strikes = 0, restricted_until = null, updated_at = now() "
                "where restricted_until <= now() returning user_id")
            for u in users:
                await add(conn, u["user_id"], "restriction_lifted", {})
    return len(users)


async def purge_old() -> int:
    """30일 지난 알림 삭제. Supabase 에서는 pg_cron 이 하지만 pg_cron 이 없는 곳에서도 지워지게 서버도 한다."""
    async with db.pool().acquire() as conn:
        res = await conn.execute("delete from notification where created_at < now() - $1::interval",
                                 timedelta(days=NOTIFICATION_KEEP_DAYS))
    return int(res.split()[-1])
