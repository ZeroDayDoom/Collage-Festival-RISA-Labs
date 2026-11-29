"""Extract all sheets from the Attendee Dataset into CSVs and print structure."""
import pandas as pd
import os

SRC = r"Datasets_extracted\Datasets-20261128T051026Z-1-001\Datasets\Attendee Dataset.xlsx"
OUT = "analysis/data"
os.makedirs(OUT, exist_ok=True)

xl = pd.ExcelFile(SRC)
print("SHEETS:", xl.sheet_names)

for sheet in xl.sheet_names:
    df = pd.read_excel(SRC, sheet_name=sheet)
    # Skip the readme/field-guide metadata sheets for CSV export but print them
    if sheet in ("Read me", "Field guide"):
        print(f"\n=== {sheet} ({len(df)} rows) - metadata, skipped for export ===")
        continue
    fname = sheet.lower().replace(" ", "_").replace("&", "and") + ".csv"
    df.to_csv(os.path.join(OUT, fname), index=False)
    print(f"\n=== {sheet} -> {fname}: {len(df)} rows, {len(df.columns)} cols ===")
    print("columns:", list(df.columns))
    print(df.head(3).to_string())
