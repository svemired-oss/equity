"""Read the four Excel models and write data/models.json.

Run:    python tools/extract_models.py           (rewrites data/models.json)
Check:  python tools/extract_models.py --check   (fails if the file no longer matches the workbooks)

Every figure the pitch pages show comes from a named cell below, so the page
and the workbook cannot drift apart. Needs: pip install openpyxl
"""
import json, sys, warnings, datetime, pathlib
import openpyxl

warnings.filterwarnings("ignore")
ROOT = pathlib.Path(__file__).resolve().parent.parent

# Where each figure lives in each workbook.
BOOKS = {
    "GD":  {"file": "GD V4.xlsx", "rev_sheet": "Income statement", "year_row": 5, "rev_row": 9,
            "cols": "BCDEFGHIJKL", "last_actual": 2025, "fiscal_note": "Calendar years"},
    "FDX": {"file": "FedEx final.xlsx", "rev_sheet": "Income statement", "year_row": 4, "rev_row": 5,
            "cols": "BCDEFHIJKL", "last_actual": 2025, "fiscal_note": "Fiscal years ending May 31"},
    "NEM": {"file": "Newmont mining NV.xlsx", "rev_sheet": "Income statement", "year_row": 2, "rev_row": 3,
            "cols": "BCDEFGHIJKL", "last_actual": 2025, "fiscal_note": "Calendar years"},
    "ECL": {"file": "ecolab dcf final.xlsx", "rev_sheet": "Income statement", "year_row": 4, "rev_row": 7,
            "cols": "BCDEFGHIJK", "last_actual": 2024, "fiscal_note": "Calendar years"},
}
COVER = {"valuationDate": "E11", "rating": "E15", "priceInModel": "E17", "valuePerShare": "E18",
         "value12Month": "E19", "dividendYield": "E22"}
DCF = {"costOfEquity": "B3", "terminalGrowth": "B19"}


def year_of(v):
    """'2026E', '2025A', 2026 or 2026.0 -> 2026"""
    return int(str(v).strip()[:4])


def extract():
    out = {"_note": "Written by tools/extract_models.py from the Excel workbooks. Do not edit by hand.",
           "units": "USD millions for revenue; USD per share for values", "models": {}}
    for ticker, cfg in BOOKS.items():
        wb = openpyxl.load_workbook(ROOT / cfg["file"], data_only=True)
        cover, dcf, inc = wb["Cover"], wb["DCF"], wb[cfg["rev_sheet"]]
        m = {"workbook": cfg["file"], "fiscalNote": cfg["fiscal_note"], "cells": {}}
        for key, cell in COVER.items():
            v = cover[cell].value
            if isinstance(v, datetime.datetime):
                v = v.date().isoformat()
            m[key] = v
            m["cells"][key] = f"Cover!{cell}"
        for key, cell in DCF.items():
            m[key] = dcf[cell].value
            m["cells"][key] = f"DCF!{cell}"
        # The Cover sheet's scenario switches: 1 bull, 2 base, 3 bear.
        switches = {}
        for r in range(9, 21):
            label, val = cover[f"H{r}"].value, cover[f"I{r}"].value
            if isinstance(label, str) and val in (1, 2, 3) and label.strip() not in ("Bull", "Base", "Bear"):
                switches[label.strip()] = val
        m["scenarioSwitches"] = switches
        m["savedScenario"] = "base" if switches and all(v == 2 for v in switches.values()) else "mixed"
        m["revenue"] = []
        for col in cfg["cols"]:
            y = year_of(inc[f"{col}{cfg['year_row']}"].value)
            m["revenue"].append({"year": y, "value": inc[f"{col}{cfg['rev_row']}"].value,
                                 "forecast": y > cfg["last_actual"]})
        m["cells"]["revenue"] = f"{cfg['rev_sheet']}!row {cfg['rev_row']}"
        out["models"][ticker] = m
    return out


if __name__ == "__main__":
    data = extract()
    target = ROOT / "data" / "models.json"
    text = json.dumps(data, indent=2) + "\n"
    if "--check" in sys.argv:
        if not target.exists() or target.read_text() != text:
            sys.exit("data/models.json does not match the workbooks. Run: python tools/extract_models.py")
        print("models.json matches the workbooks:", ", ".join(data["models"]))
    else:
        target.write_text(text)
        print("wrote", target)
