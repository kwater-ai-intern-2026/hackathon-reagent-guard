"""수집한 원본(msds.db)을 dataset/msds_dataset.csv 와 같은 열 모양의 CSV 로 만든다. (표준 라이브러리만 사용)

  python build_dataset.py                  out/msds_dataset.csv 생성 (API 호출 없음)
  python build_dataset.py --db 다른.db --out 결과.csv

원칙
- 원본에 '자료없음' 이면 빈 칸으로 두고, 어떤 칸이 비었는지 check_note 에 적는다.
- 숫자 칸(녹는점·끓는점·인화점·증기압)은 '-94.9 ℃'처럼 단순한 값만 숫자로 옮긴다.
  범위·부등호·가스·승화·분해처럼 애매하면 숫자는 비우고 *_raw 에 원문을 남기며 check_note 에 이유를 적는다.
- 이름은 &#39; 같은 HTML 문자를 되돌리고, 영문 병기는 name 에서 빼서 aliases 로 옮긴다. 원래 이름은 name_official.
- 같은 CAS 에 MSDS 가 여럿이면 최종 개정일이 가장 늦고 항목이 많은 것 하나를 쓴다.
- vendor 는 기존 dataset/msds_dataset.csv 의 값을 CAS 로 이어 붙인다 (새 시약은 빈 칸).
- 기존 열 순서는 그대로 두고 맨 끝에 name_official, aliases 만 추가했다.
"""
import argparse
import csv
import html
import re
import sqlite3
import unicodedata
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent            # 저장소 최상위
OLD = ROOT / "dataset" / "msds_dataset.csv"

COLUMNS = ["cas", "name", "chem_id", "ke_no", "un_no", "last_date", "signal_word", "pictograms", "ghs_class_kr",
           "h_codes", "p_codes", "eu_class_raw", "state_raw", "molecular_weight", "melting_c", "melting_raw",
           "boiling_c", "boiling_raw", "flash_c", "flash_raw", "vapor_pressure_kpa", "vapor_pressure_raw",
           "specific_gravity_raw", "kr_twa", "kr_stel", "kr_exposure_raw", "acgih_raw", "work_env_measure_months",
           "health_exam_months", "controlled_hazardous", "special_management", "psm", "osh_law_raw",
           "chem_control_law", "dangerous_goods_law", "waste_law", "first_aid_eye", "first_aid_skin",
           "first_aid_inhale", "first_aid_ingest", "extinguisher", "handling", "storage", "check_note", "vendor",
           "name_official", "aliases"]

# 이 H코드가 하나라도 있으면 GHS 신호어는 '위험'
DANGER_H = {"H270", "H271", "H200", "H201", "H202", "H203", "H204", "H205", "H220", "H222", "H224", "H225", "H300", "H301", "H304",
            "H310", "H311", "H314", "H318", "H330", "H331", "H334", "H340", "H350", "H360", "H370", "H372"}

NO_DATA = "자료없음"


def parts_of(raw, keep_na=False):
    """원본 한 칸 -> 조각 목록. HTML 문자 변환, '|' 분리, 출처(※)와 '자료없음' 제거."""
    text = raw or ""
    for _ in range(3):                       # &amp;#39; 처럼 겹친 경우까지
        nxt = html.unescape(text)
        if nxt == text:
            break
        text = nxt
    text = text.replace("\r\n", "\n")
    out = []
    for p in text.split("|"):
        p = " ".join(p.split())
        if p and p != NO_DATA and (keep_na or p not in ("해당없음", "(해당없음)")) and not p.startswith("※"):
            out.append(p)
    return out


def num(text):
    try:
        return float(text)
    except (TypeError, ValueError):
        return None


def fmt(v):
    return "" if v is None else repr(round(v, 4))


SIMPLE_TEMP = re.compile(r"^\s*(-?\d+(?:\.\d+)?)\s*(℃|°C|ºC|도|℉|°F)?\s*$")
VAGUE = ("가스", "승화", "삼중점", ">", "<", "이상", "이하", "~", "범위")
NOT_DECOMP = re.compile(r"분해\s*안\s*됨|분해\s*여부\s*:\s*아니요|분해되지\s*않")


def temp(raw, label, notes):
    """'-94.9 ℃' 같은 단순한 값만 섭씨 숫자로. 애매하면 비우고 이유를 notes 에."""
    if not raw:
        return None
    head = re.sub(r"\s*\(.*$", "", raw)          # 괄호 설명은 판단용으로만 쓴다
    m = SIMPLE_TEMP.match(head)
    plain = NOT_DECOMP.sub("", raw)           # '분해안됨' 같은 부정 표현은 지운 뒤 판단
    vague = [w for w in VAGUE if w in plain]
    if m and not vague:
        v = float(m.group(1))
        if m.group(2) in ("℉", "°F"):
            v = (v - 32) * 5 / 9
        elif m.group(2) is None and "℃" not in raw and "°C" not in raw:
            notes.append(f"{label} 단위 확인")
            return None
        if "분해" in plain:
            notes.append(f"{label} 분해 표기가 있음(원문 확인): {raw[:30]}")
        return v
    notes.append(f"{label} 원문 확인(범위·가스·승화 등): {raw[:30]}")
    return None


PRESSURE = re.compile(r"^\s*(-?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?)\s*(㎜Hg|mmHg|mm Hg|torr|Torr|kPa|㎪|Pa|㎩|hPa|mbar|bar|atm)(?![A-Za-z])")
TO_KPA = {"㎜Hg": 0.133322, "mmHg": 0.133322, "mm Hg": 0.133322, "torr": 0.133322, "Torr": 0.133322, "kPa": 1, "㎪": 1,
          "Pa": 0.001, "㎩": 0.001, "hPa": 0.1, "mbar": 0.1, "bar": 100, "atm": 101.325}


def pressure(raw, notes):
    if not raw:
        return None
    m = PRESSURE.match(raw)
    if not m or any(w in raw for w in ("~", ">", "<")):
        notes.append(f"증기압 원문 확인: {raw[:30]}")
        return None
    return float(m.group(1)) * TO_KPA[m.group(2)]


def months(text, key):
    m = re.search(key + r"\s*:\s*(\d+)\s*개월", text)
    return m.group(1) if m else ""


def exposure(text, kind):
    m = re.search(kind + r"\s*:?\s*([\d.]+)\s*(ppm|㎎/㎥|mg/m3|mg/㎥)", text)
    return f"{m.group(1)} {m.group(2)}" if m else ""


def ceiling(text):
    m = re.search(r"(?<![A-Za-z])C\s*:?\s*([\d.]+)\s*(ppm|㎎/㎥|mg/m3|mg/㎥)", text)
    return f"C {m.group(1)} {m.group(2)}" if m else ""


def clean_name(text):
    return " ".join(unicodedata.normalize("NFC", html.unescape(text or "")).split())


def split_name(official):
    """'염화 칼슘(CALCIUM CHLORIDE)' -> ('염화 칼슘', 'CALCIUM CHLORIDE'). 영문뿐인 괄호만 뗀다."""
    m = re.match(r"^(.*?)\s*\(([A-Za-z0-9 ,.\-']+)\)\s*$", official)
    if m and m.group(1) and re.search(r"[가-힣]", m.group(1)):
        return m.group(1).strip(), m.group(2).strip()
    return official, ""


def pick_chem(db, cas):
    """같은 CAS 의 MSDS 가 여럿이면 최종 개정일이 늦고 항목이 많은 하나."""
    rows = db.execute(
        "SELECT c.chem_id, c.name, c.ke_no, c.un_no, c.last_date, "
        "(SELECT COUNT(*) FROM items i WHERE i.chem_id=c.chem_id AND TRIM(i.detail)<>'' AND i.detail<>'자료없음') n "
        "FROM chemicals c WHERE c.cas=? ORDER BY c.last_date DESC, n DESC, c.chem_id", (cas,)).fetchall()
    return rows[0] if rows else None


def row_for(db, cas, chem, old_vendor):
    cid, name, ke, un, last, _ = chem
    items, law = {}, {}
    for code, detail in db.execute("SELECT code, detail FROM items WHERE chem_id=?", (cid,)):
        items[code] = parts_of(detail)
        law[code] = parts_of(detail, keep_na=True)   # 법규 칸은 '해당없음'도 값이다
    P = lambda *codes: [p for c in codes for p in items.get(c, [])]
    J = lambda *codes: " | ".join(P(*codes))
    notes = []
    official = clean_name(name)
    short, en = split_name(official)
    aliases = []
    for a in P("C04") + ([en] if en else []):
        for x in re.split(r"[;；]", a):
            x = x.strip()
            if x and not re.fullmatch(r"[A-Z]{2,4}\d{4,}", x):      # OHS40172 같은 관리 코드는 제외
                aliases.append(x)

    signal = (P("B0404") or [""])[0]
    h_codes = []
    for p in P("B0406"):
        m = re.match(r"^(H\d{3}[A-Za-z]*)\b", p)
        if m and m.group(1) not in h_codes:
            h_codes.append(m.group(1))
    p_codes = []
    for p in P("B040802", "B040804", "B040806", "B040808"):
        m = re.match(r"^(P\d{3}(?:\+P\d{3})*)\b", p)
        if m and m.group(1) not in p_codes:
            p_codes.append(m.group(1))
    pics = []
    for p in P("B0402"):
        m = re.match(r"^(GHS\d{2})", p)
        if m and m.group(1) not in pics:
            pics.append(m.group(1))
    if h_codes and not signal:
        notes.append("신호어 원문 없음")
    base = {re.match(r"H\d{3}", h).group(0) for h in h_codes}
    if signal == "경고" and base & DANGER_H:
        notes.append("H코드는 '위험' 기준인데 신호어는 경고: " + ",".join(sorted(base & DANGER_H)))
    if signal == "위험" and h_codes and not base & DANGER_H:
        notes.append("신호어 '위험'인데 위험 기준 H코드 없음")

    melt_raw, boil_raw, flash_raw = (P("I10") or [""])[0], (P("I12") or [""])[0], (P("I14") or [""])[0]
    vp_raw, sg_raw = (P("I22") or [""])[0], (P("I28") or [""])[0]
    melt, boil = temp(melt_raw, "녹는점", notes), temp(boil_raw, "끓는점", notes)
    flash = temp(flash_raw, "인화점", notes)
    vp = pressure(vp_raw, notes)
    if melt is not None and boil is not None and boil < melt:
        notes.append("끓는점이 녹는점보다 낮음(원문 확인)")
        melt = boil = None
    if vp is not None and boil is not None and boil < 15 and vp < 80:
        notes.append("증기압이 끓는점과 모순(단위/자릿수 확인)")
        vp = None
    if sg_raw and "공기" in sg_raw:
        notes.append("비중 기준이 공기=1 로 표기됨")

    mw = next((fmt(float(m.group(0))) for m in (re.match(r"^\d+(?:\.\d+)?", p) for p in P("I38")) if m), "")
    osh = J("O02")
    kr = J("H0202")
    first = {k: J(c) for k, c in (("eye", "D02"), ("skin", "D04"), ("inhale", "D06"), ("ingest", "D08"))}
    if not any(first.values()):
        notes.append("응급조치 4칸 모두 원본에 자료없음")
    elif not all(first.values()):
        notes.append("응급조치 일부 자료없음: " + ",".join(l for l, k in
                     (("눈", "eye"), ("피부", "skin"), ("흡입", "inhale"), ("섭취", "ingest")) if not first[k]))
    if not P("G02") or not P("G04"):
        notes.append("취급·저장 방법 원본에 자료없음")
    if not P("E02"):
        notes.append("소화 방법 원본에 자료없음")

    return {
        "cas": cas, "name": short, "chem_id": cid, "ke_no": ke or "", "un_no": next((x for x in [un or ""] + P("N02") if re.fullmatch(r"\d{4}", x or "")), ""),
        "last_date": last or "", "signal_word": signal, "pictograms": ";".join(pics), "ghs_class_kr": J("B02"),
        "h_codes": ";".join(h_codes), "p_codes": ";".join(p_codes), "eu_class_raw": J("O100418"),
        "state_raw": (P("I0202") or [""])[0], "molecular_weight": mw,
        "melting_c": fmt(melt), "melting_raw": melt_raw, "boiling_c": fmt(boil), "boiling_raw": boil_raw,
        "flash_c": fmt(flash), "flash_raw": flash_raw, "vapor_pressure_kpa": fmt(vp), "vapor_pressure_raw": vp_raw,
        "specific_gravity_raw": sg_raw, "kr_twa": exposure(kr, "TWA"), "kr_stel": exposure(kr, "STEL") or ceiling(kr),
        "kr_exposure_raw": kr, "acgih_raw": J("H0204"),
        "work_env_measure_months": months(osh, "측정주기"), "health_exam_months": months(osh, "진단주기"),
        "controlled_hazardous": "Y" if "관리대상유해물질" in osh else "N",
        "special_management": "Y" if "특별관리물질" in osh else "N",
        "psm": "Y" if "공정안전보고서" in osh or "PSM" in osh else "N",
        "osh_law_raw": osh, "chem_control_law": " | ".join(law.get("O04", [])), "dangerous_goods_law": " | ".join(law.get("O06", [])), "waste_law": " | ".join(law.get("O08", [])),
        "first_aid_eye": first["eye"], "first_aid_skin": first["skin"], "first_aid_inhale": first["inhale"],
        "first_aid_ingest": first["ingest"], "extinguisher": J("E02"), "handling": J("G02"), "storage": J("G04"),
        "check_note": "; ".join(notes), "vendor": old_vendor.get(cas, ""),
        "name_official": official, "aliases": ";".join(dict.fromkeys(a for a in aliases if a.lower() != short.lower())),
    }


def old_vendors():
    if not OLD.exists():
        return {}
    with open(OLD, encoding="utf-8-sig", newline="") as f:
        return {r["cas"]: r.get("vendor", "") for r in csv.DictReader(f)}


def build(db, out):
    vendors = old_vendors()
    rows = []
    for (cas,) in db.execute("SELECT DISTINCT cas FROM chemicals ORDER BY cas"):
        chem = pick_chem(db, cas)
        if chem:
            rows.append(row_for(db, cas, chem, vendors))
    rows.sort(key=lambda r: r["cas"])
    out = Path(out)
    out.parent.mkdir(exist_ok=True)
    tmp = out.with_name(out.name + ".tmp")
    with open(tmp, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, COLUMNS)
        w.writeheader()
        for r in rows:  # 엑셀이 수식으로 실행하지 않도록 = @ + 앞에 ' 를 붙임
            w.writerow({k: ("'" + v if isinstance(v, str) and v.startswith(("=", "@", "+")) else v) for k, v in r.items()})
    try:
        tmp.replace(out)
    except PermissionError:
        print(f"{out.name} 이 열려 있어 갱신하지 못했습니다. 엑셀을 닫고 다시 실행하세요.")
        return
    flagged = sum(1 for r in rows if r["check_note"])
    print(f"{out} 생성: {len(rows)}종, 확인 메모가 있는 시약 {flagged}종")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--db", default=str(HERE / "msds.db"))
    ap.add_argument("--out", default=str(HERE / "out" / "msds_dataset.csv"))
    a = ap.parse_args()
    build(sqlite3.connect(a.db), a.out)
