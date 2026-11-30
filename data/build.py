"""Собирает данные приложения из сохранённых ответов источников (сеть не нужна).

Запуск: cd data && python3 build.py
Вход: raw/prices.csv.gz (fetch_prices.py), raw/composition.json (fetch_composition.py).
Выход: ../src/data/prices.json (последний месяц), ../src/data/series.json (помесячно с 2025 года),
       ../src/data/composition.json (состав продуктов набора мамы).
"""
from __future__ import annotations

import csv
import gzip
import json
from pathlib import Path

from goods import GOODS, PLACES

HERE = Path(__file__).resolve().parent
RAW = HERE / "raw"
OUT = HERE.parent / "src" / "data"
SERIES_FROM = (2025, 1)
# «Российская Федерация» в ЕМИСС с 2023 года пустая, Россию даёт ряд «без учёта новых субъектов»
PLACE_ALIASES = {"RU_OLD": "RU"}
SKIP_PLACES = {"RU"}


def load_prices() -> list[dict]:
    by_title = {v: k for k, v in GOODS.items()}
    by_place = {v: k for k, v in PLACES.items()}
    rows = []
    with gzip.open(RAW / "prices.csv.gz", "rt", encoding="utf-8") as fh:
        for r in csv.DictReader(fh):
            place = by_place[r["place"]]
            if place in SKIP_PLACES:
                continue
            rows.append({"place": PLACE_ALIASES.get(place, place), "good": by_title[r["good"]],
                         "ym": (int(r["year"]), int(r["month"])), "price": float(r["price"])})
    return rows


def latest(rows: list[dict]) -> tuple[tuple[int, int], dict]:
    """Последний месяц, где есть данные по всем регионам; цены этого месяца по каждому месту."""
    newest = max(r["ym"] for r in rows)
    table: dict[str, dict[str, float]] = {}
    for r in rows:
        if r["ym"] == newest:
            table.setdefault(r["place"], {})[r["good"]] = round(r["price"], 2)
    return newest, table


def series(rows: list[dict]) -> dict:
    months = sorted({r["ym"] for r in rows if r["ym"] >= SERIES_FROM})
    index = {ym: i for i, ym in enumerate(months)}
    out: dict[str, dict[str, list]] = {}
    for r in rows:
        if r["ym"] in index:
            line = out.setdefault(r["place"], {}).setdefault(r["good"], [None] * len(months))
            line[index[r["ym"]]] = round(r["price"], 2)
    return {"months": [f"{y}-{m:02d}" for y, m in months], "prices": out}


def main() -> None:
    rows = load_prices()
    (year, month), table = latest(rows)
    names = {PLACE_ALIASES.get(k, k): v for k, v in PLACES.items() if k not in SKIP_PLACES}
    names["RU"] = "Россия в среднем"
    OUT.mkdir(parents=True, exist_ok=True)
    prices = {
        "source": "Росстат, ЕМИСС, показатель 31448 «Средние потребительские цены (тарифы) на товары и услуги»",
        "url": "https://www.fedstat.ru/indicator/31448",
        "period": f"{year}-{month:02d}",
        "places": names,
        "goods": GOODS,
        "prices": table,
    }
    (OUT / "prices.json").write_text(json.dumps(prices, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    (OUT / "series.json").write_text(json.dumps(series(rows), ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    comp = json.loads((RAW / "composition.json").read_text(encoding="utf-8"))
    (OUT / "composition.json").write_text(json.dumps(comp, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    missing = {p: sorted(set(GOODS) - set(g)) for p, g in table.items() if set(GOODS) - set(g)}
    print("период", prices["period"], "мест", len(table), "без цены:", missing)


if __name__ == "__main__":
    main()
