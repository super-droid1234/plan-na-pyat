"""ЕМИСС (fedstat.ru): средние потребительские цены Росстата, показатель 31448.

Клиент написан для «План на пять». Сайт отвечает только с российских IP и только напрямую
(без прокси); цепочка сертификатов Минцифры лежит в raw/ru_ca_bundle.pem.

    rows = Emiss().prices(goods={...}, places={...}, years={"2025", "2026"})

Каждая строка: {"place", "good", "year", "month", "price"}. Ответ SDMX сохраняется в raw/.
"""
from __future__ import annotations

import http.cookiejar
import json
import re
import ssl
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from dataclasses import dataclass
from html import unescape
from pathlib import Path

import certifi

HERE = Path(__file__).resolve().parent
RAW = HERE / "raw"
SITE = "https://www.fedstat.ru"
INDICATOR = 31448
MONTHS = ("январь", "февраль", "март", "апрель", "май", "июнь", "июль",
          "август", "сентябрь", "октябрь", "ноябрь", "декабрь")
F_YEAR, F_GOOD, F_PLACE, F_MONTH = "3", "58273", "57831", "33560"
SDMX_NS = "{http://www.SDMX.org/resources/SDMXML/schemas/v1_0/generic}"


def _literal(src: str, key: str) -> str:
    """Текст JS-литерала ({...} или [...]) после «key:» по балансу скобок."""
    start = src.index(key + ":") + len(key) + 1
    while src[start] not in "[{":
        start += 1
    opening = src[start]
    closing = "]" if opening == "[" else "}"
    depth = 0
    for pos in range(start, len(src)):
        depth += (src[pos] == opening) - (src[pos] == closing)
        if depth == 0:
            return src[start:pos + 1]
    raise ValueError(f"не закрыт литерал {key}")


def js_to_json(text: str):
    """Страница отдаёт настройки таблицы JS-объектом: одинарные кавычки, ключи без кавычек."""
    # \uXXXX внутри строк — валидные escape-последовательности JSON, их не трогаем
    text = re.sub(r"'((?:[^'\\]|\\.)*)'",
                  lambda m: '"' + m.group(1).replace("\\'", "'").replace('"', '\\"') + '"', text)
    text = re.sub(r"([{,]\s*)([A-Za-z_0-9]+)\s*:", r'\1"\2":', text)
    text = re.sub(r",\s*([}\]])", r"\1", text)
    return json.loads(text)


@dataclass
class Grid:
    title: str
    token_field: str
    token: str
    filters: dict
    rows_dims: list
    cols_dims: list

    def titles(self, fid: str) -> dict[str, str]:
        return {vid: unescape(v["title"]).strip() for vid, v in self.filters[fid]["values"].items()}


class Emiss:
    def __init__(self) -> None:
        ctx = ssl.create_default_context(cafile=certifi.where())
        bundle = RAW / "ru_ca_bundle.pem"
        if bundle.exists():
            ctx.load_verify_locations(cafile=str(bundle))
        self._http = urllib.request.build_opener(
            urllib.request.ProxyHandler({}),
            urllib.request.HTTPSHandler(context=ctx),
            urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()),
        )

    def _call(self, url: str, form: list[tuple[str, str]] | None = None) -> bytes:
        body = urllib.parse.urlencode(form).encode() if form else None
        headers = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/124 Safari/537.36",
                   "Accept-Language": "ru-RU,ru;q=0.9"}
        if body:
            headers["Content-Type"] = "application/x-www-form-urlencoded"
        for attempt in range(1, 6):
            try:
                with self._http.open(urllib.request.Request(url, body, headers), timeout=180) as resp:
                    return resp.read()
            except urllib.error.HTTPError as err:
                if err.code != 503 or attempt == 5:  # 503 = просьба подождать
                    raise
                time.sleep(20 * attempt)
        raise RuntimeError("недостижимо")

    def grid(self, indicator: int = INDICATOR) -> Grid:
        page = self._call(f"{SITE}/indicator/{indicator}").decode("utf-8")
        script = page[page.index("new FGrid("):]
        holder = page[page.index('id="downloadTokenHolder"'):]
        holder = holder[:holder.index("</div>")]
        fields = dict(re.findall(r'name="([^"]+)"[^>]*value="([^"]*)"', holder))
        token_field = fields["struts.token.name"]
        title = js_to_json(re.search(r"title: ('(?:[^'\\]|\\.)*')", script).group(1))
        return Grid(title=title, token_field=token_field, token=fields[token_field],
                    filters=js_to_json(_literal(script, "filters")),
                    rows_dims=js_to_json(_literal(script, "left_columns")),
                    cols_dims=js_to_json(_literal(script, "top_columns")))

    def prices(self, goods: set[str], places: set[str], years: set[str], raw_name: str) -> list[dict]:
        grid = self.grid()
        wanted = {F_YEAR: years, F_GOOD: goods, F_PLACE: places}
        for fid, names in wanted.items():
            present = grid.titles(fid)
            lost = names - set(present.values())
            if lost:
                raise KeyError(f"в ЕМИСС нет: {sorted(lost)}")
            grid.filters[fid]["values"] = {vid: v for vid, v in grid.filters[fid]["values"].items()
                                           if present[vid] in names}
        form = [("title", grid.title), ("struts.token.name", grid.token_field),
                (grid.token_field, grid.token), ("id", str(INDICATOR))]
        for fid in grid.filters:
            where = ("lineObjectIds" if int(fid) in grid.rows_dims
                     else "columnObjectIds" if int(fid) in grid.cols_dims else "filterObjectIds")
            form.append((where, fid))
        for fid, flt in grid.filters.items():
            form += [("selectedFilterIds", f"{fid}_{vid}") for vid in flt["values"]]
        xml = self._call(f"{SITE}/indicator/downloadData.do?format=sdmx", form)
        RAW.mkdir(exist_ok=True)
        (RAW / raw_name).write_bytes(xml)
        return read_sdmx(xml)


def read_sdmx(xml: bytes) -> list[dict]:
    """SDMX generic -> строки {place, good, year, month, price}."""
    root = ET.fromstring(xml)
    codes: dict[str, dict[str, str]] = {}
    for code_list in root.iter():
        if code_list.tag.endswith("CodeList"):
            names = {}
            for code in code_list:
                if code.tag.endswith("Code"):
                    desc = next((d.text for d in code if d.tag.endswith("Description")), "") or ""
                    names[code.get("value")] = desc.strip()
            codes[code_list.get("id")] = names
    out = []
    for series in root.iter(SDMX_NS + "Series"):
        key = {v.get("concept"): v.get("value") for v in series.find(SDMX_NS + "SeriesKey")}
        attrs = series.find(SDMX_NS + "Attributes")
        if attrs is not None:
            key.update({v.get("concept"): v.get("value") for v in attrs})
        for obs in series.findall(SDMX_NS + "Obs"):
            value = obs.find(SDMX_NS + "ObsValue").get("value")
            if value in (None, ""):
                continue
            out.append({
                "place": codes["s_OKATO"][key["s_OKATO"]],
                "good": codes["s_grtov"][key["s_grtov"]].strip(),
                "year": int(obs.find(SDMX_NS + "Time").text),
                "month": MONTHS.index(key["PERIOD"].strip()) + 1,
                "price": float(value.replace(",", ".")),
            })
    return out
