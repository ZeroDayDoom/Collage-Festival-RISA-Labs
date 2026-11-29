"""Export each slide of the native PPTX decks to PNG via PowerPoint COM for visual verification."""
import win32com.client
import os, sys

sys.stdout.reconfigure(encoding="utf-8")
here = os.path.abspath(".")
outdir = os.path.join(here, "slides", "pptx_check")
os.makedirs(outdir, exist_ok=True)

app = win32com.client.Dispatch("PowerPoint.Application")
files = [
    ("Ankit_Rewar_23B2176_Growth_Strategy.pptx", "deck3"),
    ("Ankit_Rewar_23B2176_Growth_Strategy_with_story.pptx", "deck4"),
]
try:
    for fname, tag in files:
        pres = app.Presentations.Open(os.path.join(here, fname), WithWindow=False, ReadOnly=True)
        for i, slide in enumerate(pres.Slides, start=1):
            slide.Export(os.path.join(outdir, f"{tag}_s{i}.png"), "PNG", 1600, 900)
        pres.Close()
        print(f"exported {fname}")
finally:
    app.Quit()
print("done ->", outdir)
