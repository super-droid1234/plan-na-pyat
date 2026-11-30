"""Скачивает состав продуктов набора мамы: ФИЦ питания (web.ion.ru) и фолаты из USDA SR Legacy.

Запуск: cd data && python3 fetch_composition.py
Нужно: raw/usda/sr_legacy.zip (скачать: https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip)
Результат: raw/composition.json
"""
from __future__ import annotations

import csv
import html
import http.cookiejar
import io
import json
import re
import time
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path

from composition_sources import COMPOSITION, ION_FIELDS, USDA_FOLATE

HERE = Path(__file__).resolve().parent
ION_URL = "http://web.ion.ru/food/FD_tree_grid.aspx"
USDA_ZIP = HERE / "raw" / "usda" / "sr_legacy.zip"
OUT = HERE / "raw" / "composition.json"


class Ion:
    """Дерево ASP.NET: состав открывается POST-запросом по узлу. Нужна cookie-сессия и прямое соединение."""

    def __init__(self) -> None:
        self._http = urllib.request.build_opener(urllib.request.ProxyHandler({}),
                                                 urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
        page = self._open()
        self._state = dict(re.findall(r'<input type="hidden" name="([^"]+)" id="[^"]*" value="([^"]*)"', page))

    def _open(self, form: dict | None = None) -> str:
        body = urllib.parse.urlencode(form).encode() if form else None
        headers = {"User-Agent": "Mozilla/5.0 (Macintosh) Chrome/131 Safari/537.36"}
        if body:
            headers["Content-Type"] = "application/x-www-form-urlencoded"
        with self._http.open(urllib.request.Request(ION_URL, body, headers), timeout=90) as resp:
            return resp.read().decode("utf-8", "ignore")

    def composition(self, node: str) -> dict[str, float]:
        page = self._open({**self._state, "__EVENTTARGET": "TV_1", "__EVENTARGUMENT": node})
        return parse_ion(page)


def parse_ion(page: str) -> dict[str, float]:
    """Таблица «Наименование | Значение» внизу страницы -> {поле: число}."""
    page = re.sub(r"(?is)<(script|style)[^>]*>.*?</\1>", " ", page)
    cells = [re.sub(r"<[^>]+>", "", html.unescape(c)).strip() for c in re.findall(r"<td[^>]*>(.*?)</td>", page, flags=re.S)]
    out: dict[str, float] = {}
    for name, value in zip(cells, cells[1:]):
        if re.search(r", в (%|мг%|мкг%|ккал\.)$", name) and re.fullmatch(r"-?\d+(,\d+)?", value):
            out[name] = float(value.replace(",", "."))
    return out


def usda_folate(descriptions: set[str]) -> dict[str, float]:
    with zipfile.ZipFile(USDA_ZIP) as zf:
        def table(name: str):
            member = next(n for n in zf.namelist() if n.endswith("/" + name))
            return csv.DictReader(io.TextIOWrapper(zf.open(member), encoding="utf-8"))
        ids = {r["fdc_id"]: r["description"] for r in table("food.csv") if r["description"] in descriptions}
        lost = descriptions - set(ids.values())
        if lost:
            raise KeyError(f"в USDA SR Legacy нет: {sorted(lost)}")
        found: dict[str, dict[str, float]] = {}
        for r in table("food_nutrient.csv"):
            if r["fdc_id"] in ids and r["nutrient_id"] in USDA_FOLATE:
                found.setdefault(ids[r["fdc_id"]], {})[r["nutrient_id"]] = float(r["amount"])
        # первое из списка USDA_FOLATE, что есть у продукта
        return {name: next(v[n] for n in USDA_FOLATE if n in v) for name, v in found.items()}


def main() -> None:
    ion = Ion()
    folate = usda_folate({usda for _, _, usda in COMPOSITION.values()})
    items = {}
    for pid, (node, ion_name, usda) in COMPOSITION.items():
        comp = ion.composition(node)
        missing = [f for f in ION_FIELDS.values() if f not in comp]
        if missing:
            raise RuntimeError(f"{pid}: у узла {node} нет полей {missing}")
        if usda not in folate:
            raise RuntimeError(f"{pid}: в USDA нет фолатов для «{usda}»")
        items[pid] = {
            "ion": {"node": node, "name": ion_name},
            "usda": usda,
            "per100g": {k: comp[src] for k, src in ION_FIELDS.items()} | {"folate": folate[usda]},
        }
        print(pid, items[pid]["per100g"])
        time.sleep(0.7)
    OUT.write_text(json.dumps({"fetched": time.strftime("%Y-%m-%d"), "ion": ION_URL,
                               "usda": "FoodData Central SR Legacy 2018-04", "items": items},
                              ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()
