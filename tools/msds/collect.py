"""KOSHA MSDS 수집 (표준 라이브러리만 사용). 내 컴퓨터에서 돌리는 수집 도구(수집 DB·결과 CSV 는 git 제외).

  python collect.py                 수집(오늘 한도까지) 후 CSV 내보내기
  python collect.py run --limit 9   이번에 9종만
  python collect.py status          진행 상황
  python collect.py export                CSV 만 다시 생성 (API 호출 없음)
  python collect.py reset           수집 데이터 초기화 (처음부터 다시)

원본은 msds.db 에 그대로 보관한다. export 때 out/ 에 항목별 CSV 와 dataset/msds_dataset.csv 형식의
out/msds_dataset.csv 를 만든다 (만드는 규칙은 build_dataset.py). 이 파일을 확인한 뒤 직접 dataset/ 에 옮긴다.
"""
import argparse
import csv
import datetime
import html
import os
import sqlite3
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
import re
import unicodedata
from pathlib import Path

HERE = Path(__file__).resolve().parent
DB_PATH = HERE / "msds.db"
OUT = HERE / "out"
BASE = "https://apis.data.go.kr/B552468/msdschem1"
CALLS_PER_CHEM = 17          # 검색 1 + 상세 16 (chemId 가 여러 개면 더 늘어남)
RETRY = 3
STOP_CODES = {"20", "22", "30", "31", "32"}  # 권한/한도/키 오류: 계속하면 안 됨


class Stop(Exception):
    """전체 실행을 멈춰야 하는 상황."""


class Failed(Exception):
    """해당 물질만 실패."""


def load_key():
    key = os.environ.get("KOSHA_KEY")
    for path in (HERE / ".env", HERE.parent.parent / ".env"):
        if key:
            break
        if path.exists():
            for line in path.read_text(encoding="utf-8-sig").splitlines():
                name, sep, value = line.partition("=")
                if sep and name.strip() == "KOSHA_KEY":
                    key = value.strip().strip("\"'")
    if not key:
        raise Stop("KOSHA_KEY 가 없습니다 (.env 확인).")
    return key


def open_db():
    db = sqlite3.connect(DB_PATH)
    db.executescript("""
    CREATE TABLE IF NOT EXISTS queue(cas TEXT PRIMARY KEY, status TEXT NOT NULL DEFAULT 'pending',
        tries INTEGER NOT NULL DEFAULT 0, message TEXT);
    CREATE TABLE IF NOT EXISTS chemicals(chem_id TEXT PRIMARY KEY, cas TEXT, name TEXT, ke_no TEXT,
        un_no TEXT, en_no TEXT, last_date TEXT, fetched_at TEXT);
    CREATE TABLE IF NOT EXISTS items(chem_id TEXT, section INTEGER, code TEXT, parent TEXT, lev TEXT,
        ord TEXT, name TEXT, detail TEXT);
    CREATE INDEX IF NOT EXISTS items_chem ON items(chem_id);
    CREATE TABLE IF NOT EXISTS calls(day TEXT PRIMARY KEY, n INTEGER NOT NULL);
    """)
    return db


def used_today(db):
    row = db.execute("SELECT n FROM calls WHERE day=?", (str(datetime.date.today()),)).fetchone()
    return row[0] if row else 0


def request(db, key, limit, op, **params):
    """API 1회 호출. 재시도를 포함해 모든 시도를 일일 호출 수에 기록한다."""
    url = f"{BASE}/{op}?" + urllib.parse.urlencode({**params, "serviceKey": key})
    last = ""
    for attempt in range(RETRY):
        if used_today(db) >= limit:
            raise Stop("오늘 호출 한도에 도달했습니다. 내일 이어서 실행됩니다.")
        with db:
            db.execute("INSERT INTO calls VALUES(?,1) ON CONFLICT(day) DO UPDATE SET n=n+1",
                       (str(datetime.date.today()),))
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=30) as res:
                body = res.read()
        except urllib.error.HTTPError as e:
            body = e.read()
            if e.code == 429 or e.code >= 500:
                last = f"HTTP {e.code}"
                time.sleep(2 ** attempt * 2)
                continue
            text = body.decode("utf-8", "replace").replace(key, "<KEY>")
            text = text.replace(urllib.parse.quote_plus(key), "<KEY>")
            raise Stop(f"HTTP {e.code} / {op}\n{text[:500]}")
        except OSError as e:  # 네트워크 끊김, 시간 초과
            last = type(e).__name__
            time.sleep(2 ** attempt * 2)
            continue
        try:
            root = ET.fromstring(body)
        except ET.ParseError:
            last = "XML 이 아닌 응답"
            time.sleep(2 ** attempt * 2)
            continue
        code = root.findtext(".//resultCode") or root.findtext(".//returnReasonCode")
        if code != "00":
            msg = root.findtext(".//resultMsg") or root.findtext(".//returnAuthMsg")
            if code in STOP_CODES:
                raise Stop(f"API 오류 {code}: {msg}")
            last = f"API 오류 {code}: {msg}"
            time.sleep(2 ** attempt * 2)
            continue
        time.sleep(0.3)
        return [{c.tag: (c.text or "").strip() for c in i} for i in root.iter("item")]
    raise Failed(last)


def valid_cas(cas):
    parts = cas.split("-")
    if len(parts) != 3 or not all(p.isdigit() for p in parts) or len(parts[2]) != 1:
        return False
    digits = (parts[0] + parts[1])[::-1]
    return sum(i * int(d) for i, d in enumerate(digits, 1)) % 10 == int(parts[2])


def load_queue(db):
    path = HERE / "cas_list.txt"
    if not path.exists():
        raise Stop(f"CAS 목록이 없습니다: {path}")
    with db:
        for line in path.read_text(encoding="utf-8-sig").splitlines():
            cas = line.split("#")[0].strip()
            if not cas:
                continue
            if valid_cas(cas):
                db.execute("INSERT OR IGNORE INTO queue(cas) VALUES(?)", (cas,))
            else:
                print("CAS 형식/검증숫자 오류, 건너뜀:", cas)


def save(db, cas, chems, items):
    """물질 하나를 한 트랜잭션으로 저장. 중간에 끊기면 아무것도 남지 않는다."""
    now = datetime.datetime.now().isoformat(timespec="seconds")
    with db:
        for c in chems:
            cid = c["chemId"]
            db.execute("DELETE FROM items WHERE chem_id=?", (cid,))
            db.execute("INSERT OR REPLACE INTO chemicals VALUES(?,?,?,?,?,?,?,?)",
                       (cid, cas, clean_name(c.get("chemNameKor")), c.get("keNo"), c.get("unNo"),
                        c.get("enNo"), c.get("lastDate"), now))
        db.executemany("INSERT INTO items VALUES(?,?,?,?,?,?,?,?)", items)
        db.execute("INSERT INTO queue(cas,status) VALUES(?,'done') ON CONFLICT(cas) "
                   "DO UPDATE SET status='done', message=NULL", (cas,))


def reset(db, yes):
    """수집 결과와 진행 기록을 비움. .env, cas_list.txt, 오늘 호출 수는 유지."""
    if not yes and input("수집한 데이터를 모두 지웁니다. 계속하려면 yes 입력: ").strip() != "yes":
        print("취소했습니다.")
        return
    with db:
        for table in ("queue", "chemicals", "items"):
            db.execute(f"DELETE FROM {table}")
    for name in ("chemicals.csv", "items_clean.csv", "item_values.csv", "msds_dataset.csv"):
        for path in (OUT / name, OUT / (name + ".tmp")):
            try:
                path.unlink(missing_ok=True)
            except PermissionError:
                print(f"{path.name} 이 열려 있어 지우지 못했습니다. 엑셀을 닫고 직접 삭제하세요.")
    print("초기화했습니다. python collect.py 로 처음부터 수집합니다.")


def fetch_chemical(db, key, limit, cas):
    found = request(db, key, limit, "getChemList001", searchWrd=cas, searchCnd=1, pageNo=1, numOfRows=100)
    chems = [c for c in found if c.get("casNo") == cas]
    items = []
    for c in chems:
        for n in range(1, 17):
            for r in request(db, key, limit, f"getChemDetail{n:02d}1", chemId=c["chemId"]):
                items.append((c["chemId"], n, r.get("msdsItemCode"), r.get("upMsdsItemCode"),
                              r.get("lev"), r.get("ordrIdx"), r.get("msdsItemNameKor"), r.get("itemDetail", "")))
    if chems and not items:
        raise Failed("상세 항목이 비어 있음")
    return chems, items


def run(db, max_new, limit):
    load_queue(db)
    key = load_key()
    todo = [r[0] for r in db.execute(
        "SELECT cas FROM queue WHERE status='pending' OR (status='failed' AND tries<3) ORDER BY tries, rowid")]
    todo = todo[:max_new] if max_new else todo
    streak = 0
    for i, cas in enumerate(todo, 1):
        if limit - used_today(db) < CALLS_PER_CHEM:
            print("남은 한도가 부족해 오늘은 여기까지입니다.")
            break
        try:
            chems, items = fetch_chemical(db, key, limit, cas)
        except Failed as e:
            with db:
                db.execute("UPDATE queue SET status='failed', tries=tries+1, message=? WHERE cas=?", (str(e), cas))
            print(f"[{i}/{len(todo)}] 실패 {cas}: {e}")
            streak += 1
            if streak >= 5:
                raise Stop("5종 연속 실패. 서버나 네트워크 상태를 확인하세요.")
            continue
        streak = 0
        if not chems:
            with db:
                db.execute("UPDATE queue SET status='not_found' WHERE cas=?", (cas,))
            print(f"[{i}/{len(todo)}] 검색 결과 없음 {cas}")
            continue
        save(db, cas, chems, items)
        print(f"[{i}/{len(todo)}] 완료 {cas} {len(items)}행 (오늘 호출 {used_today(db)})")


def clean_name(text):
    """시약 이름: HTML 문자(&#39; 등)를 되돌리고 공백을 정리한다. (예전 코드는 항목 값만 정리해서 이름에 &#39; 가 남았다)"""
    return " ".join(unicodedata.normalize("NFC", html.unescape(text or "")).split())


def clean(text):
    """HTML 문자 변환, '|' 분리, 빈 조각 제거. 내용 자체는 바꾸지 않는다."""
    text = html.unescape(text or "").replace("\r\n", "\n")
    return [p for p in (" ".join(s.split()) for s in text.split("|")) if p]


def write_csv(name, header, rows):
    OUT.mkdir(exist_ok=True)
    tmp = OUT / (name + ".tmp")
    with open(tmp, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.writer(f)
        w.writerow(header)
        for row in rows:  # 엑셀이 수식으로 실행하지 않도록 = @ 앞에 ' 를 붙임
            w.writerow(["'" + v if isinstance(v, str) and v.startswith(("=", "@")) else v for v in row])
    try:
        os.replace(tmp, OUT / name)
    except PermissionError:
        print(f"{name} 이 열려 있어 갱신하지 못했습니다. 엑셀을 닫고 export 를 다시 실행하세요.")


def export(db):
    write_csv("chemicals.csv", ["chem_id", "cas", "name", "ke_no", "un_no", "en_no", "last_date", "fetched_at"],
              db.execute("SELECT * FROM chemicals ORDER BY cas, chem_id"))
    parents = {(c, p) for c, p in db.execute("SELECT DISTINCT chem_id, parent FROM items")}
    wide, long = [], []
    query = ("SELECT i.chem_id, c.cas, i.section, i.code, i.parent, i.name, i.detail FROM items i "
             "JOIN chemicals c USING(chem_id) ORDER BY c.cas, i.chem_id, i.section, CAST(i.ord AS INTEGER)")
    for cid, cas, sec, code, parent, name, raw in db.execute(query):
        parts = clean(raw)
        text = " | ".join(parts)
        wide.append([cid, cas, sec, code, parent, name, text,
                     int((cid, code) in parents), int(text == "자료없음"),
                     int("…" in text or "명시한다" in text), raw])
        for n, part in enumerate(parts, 1):
            if part != "자료없음":
                long.append([cid, cas, sec, code, name, n, part])
    write_csv("items_clean.csv", ["chem_id", "cas", "section", "code", "parent", "name", "value",
              "is_heading", "no_data", "has_placeholder", "raw"], wide)
    write_csv("item_values.csv", ["chem_id", "cas", "section", "code", "name", "seq", "value"], long)
    print(f"내보내기 완료: {OUT} (항목 {len(wide)}행, 값 {len(long)}행)")
    import build_dataset
    build_dataset.build(db, OUT / "msds_dataset.csv")


def status(db, limit):
    for s, n in db.execute("SELECT status, COUNT(*) FROM queue GROUP BY status"):
        print(f"{s}: {n}종")
    left = db.execute("SELECT COUNT(*) FROM queue WHERE status='pending'").fetchone()[0]
    print(f"오늘 호출 {used_today(db)}/{limit}, 남은 물질의 최소 소요 일수 약 {-(-left // (limit // CALLS_PER_CHEM))}일")
    for cas, msg in db.execute("SELECT cas, message FROM queue WHERE status='failed'"):
        print("실패:", cas, msg)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("command", nargs="?", default="run", choices=["run", "status", "export", "reset"])
    ap.add_argument("--yes", action="store_true", help="reset 확인 생략")
    ap.add_argument("--limit", type=int, default=0, help="이번에 받을 최대 물질 수 (0=한도까지)")
    ap.add_argument("--daily-calls", type=int, default=1900, help="하루 호출 상한 (개발계정 2000, 여유 100)")
    args = ap.parse_args()
    if args.daily_calls < CALLS_PER_CHEM:
        ap.error("--daily-calls 는 17 이상이어야 합니다.")
    lock = sqlite3.connect(HERE / "run.lock", timeout=0)  # 동시 실행 방지, 비정상 종료 시 자동 해제
    try:
        lock.execute("BEGIN EXCLUSIVE")
    except sqlite3.OperationalError:
        sys.exit("이미 실행 중입니다.")
    try:
        execute(args)
    finally:
        lock.close()


def execute(args):
    db = open_db()
    code = 0
    if args.command == "reset":
        reset(db, args.yes)
        return
    try:
        if args.command == "status":
            load_queue(db)
            status(db, args.daily_calls)
            return
        if args.command == "run":
            run(db, args.limit, args.daily_calls)
    except Stop as e:
        print("중단:", e)
        code = 1
    except KeyboardInterrupt:
        print("사용자 중단. 완료한 물질은 저장되어 있습니다.")
        code = 130
    export(db)
    sys.exit(code)


if __name__ == "__main__":
    main()
