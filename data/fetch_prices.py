"""Скачивает цены Росстата (ЕМИСС 31448) по 13 регионам программы и России.

Запуск: cd data && python3 fetch_prices.py   (нужен российский IP)
Результат: raw/emiss_31448.xml (как отдал сайт, в git не кладём) и raw/prices.csv.gz (place,good,year,month,price).
"""
import csv
import gzip
import sys

from emiss import RAW, Emiss
from goods import GOODS, PLACES

YEARS = {"2024", "2025", "2026"}

if __name__ == "__main__":
    rows = Emiss().prices(set(GOODS.values()), set(PLACES.values()), YEARS, "emiss_31448.xml")
    rows.sort(key=lambda r: (r["place"], r["good"], r["year"], r["month"]))
    with gzip.open(RAW / "prices.csv.gz", "wt", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=["place", "good", "year", "month", "price"])
        w.writeheader()
        w.writerows(rows)
    last = max((r["year"], r["month"]) for r in rows)
    print(len(rows), "наблюдений, последний месяц", last, file=sys.stderr)
