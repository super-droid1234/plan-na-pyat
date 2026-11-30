"""Проверки разбора ответов источников на маленьких образцах (сеть не нужна)."""
import gzip
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))

import build  # noqa: E402
from emiss import js_to_json, read_sdmx  # noqa: E402
from fetch_composition import parse_ion  # noqa: E402

SDMX = """<?xml version="1.0" encoding="UTF-8"?>
<GenericData xmlns="http://www.SDMX.org/resources/SDMXML/schemas/v1_0/message"
  xmlns:generic="http://www.SDMX.org/resources/SDMXML/schemas/v1_0/generic"
  xmlns:structure="http://www.SDMX.org/resources/SDMXML/schemas/v1_0/structure">
 <CodeLists>
  <structure:CodeList id="s_OKATO"><structure:Code value="75"><structure:Description>Челябинская область</structure:Description></structure:Code></structure:CodeList>
  <structure:CodeList id="s_grtov"><structure:Code value="1"><structure:Description>Подгузники детские бумажные, 10 шт. </structure:Description></structure:Code></structure:CodeList>
 </CodeLists>
 <DataSet>
  <generic:Series>
   <generic:SeriesKey><generic:Value concept="s_OKATO" value="75"/><generic:Value concept="s_grtov" value="1"/><generic:Value concept="PERIOD" value="сентябрь"/></generic:SeriesKey>
   <generic:Attributes/>
   <generic:Obs><generic:Time>2026</generic:Time><generic:ObsValue value="185,4"/></generic:Obs>
   <generic:Obs><generic:Time>2025</generic:Time><generic:ObsValue value=""/></generic:Obs>
  </generic:Series>
 </DataSet>
</GenericData>""".encode()


def js_escaped(text):
    """Как ЕМИСС отдаёт кириллицу в JS: escape-последовательности вида обратная косая + u + 4 цифры."""
    return "".join(chr(92) + "u%04X" % ord(c) for c in text)


def test_read_sdmx():
    rows = read_sdmx(SDMX)
    assert rows == [{"place": "Челябинская область", "good": "Подгузники детские бумажные, 10 шт.",
                     "year": 2026, "month": 9, "price": 185.4}]


def test_js_to_json_keeps_unicode_escapes():
    js = "{58273: {title: '" + js_escaped("Под") + "', values: {'1': {title: 'a" + chr(92) + "'b'},}}}"
    data = js_to_json(js)
    assert data["58273"]["title"] == "Под"
    assert data["58273"]["values"]["1"]["title"] == "a'b"


def test_parse_ion():
    page = "<table><tr><td>Белок, в %</td><td>12,7</td></tr><tr><td>Кальций, в мг%</td><td>55</td></tr>" \
           "<tr><td>Энерг ценн, в ккал.</td><td>157</td></tr><tr><td>Примечание</td><td>текст</td></tr></table>"
    assert parse_ion(page) == {"Белок, в %": 12.7, "Кальций, в мг%": 55.0, "Энерг ценн, в ккал.": 157.0}


def test_build_outputs_match_raw():
    """Собранный prices.json содержит последний месяц и все 13 регионов + Россию."""
    rows = build.load_prices()
    (year, month), table = build.latest(rows)
    assert (year, month) >= (2026, 9)
    assert len(table) == 14
    assert all(len(goods) >= 40 for goods in table.values())
    app = json.loads((HERE.parent.parent / "src" / "data" / "prices.json").read_text(encoding="utf-8"))
    assert app["period"] == f"{year}-{month:02d}"
    assert app["prices"]["CHE"]["diapers10"] == table["CHE"]["diapers10"]


def test_raw_prices_are_gzipped():
    with gzip.open(HERE.parent / "raw" / "prices.csv.gz", "rt", encoding="utf-8") as fh:
        assert fh.readline().strip() == "place,good,year,month,price"
