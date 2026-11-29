"""Build PPTX versions of both slide decks from the rendered slide PNGs (2560x1440 each)."""
from pptx import Presentation
from pptx.util import Inches

def build(pngs, out_path, title):
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank = prs.slide_layouts[6]  # blank layout
    for png in pngs:
        slide = prs.slides.add_slide(blank)
        slide.shapes.add_picture(png, 0, 0, width=prs.slide_width, height=prs.slide_height)
    core = prs.core_properties
    core.title = title
    core.author = "Ankit Rewar (23B2176)"
    prs.save(out_path)
    print(f"saved {out_path} with {len(pngs)} slides")

build([f"slides/pptx_slide{i}.png" for i in (1, 2, 3)],
      "Ankit_Rewar_23B2176_Growth_Strategy.pptx",
      "RISA Growth APM Assignment - Ankit Rewar (23B2176)")

build([f"slides/pptx_slide{i}.png" for i in (1, 2, 3, 4)],
      "Ankit_Rewar_23B2176_Growth_Strategy_with_story.pptx",
      "RISA Growth APM Assignment (with AI story) - Ankit Rewar (23B2176)")

# verify by reopening
for f in ("Ankit_Rewar_23B2176_Growth_Strategy.pptx",
          "Ankit_Rewar_23B2176_Growth_Strategy_with_story.pptx"):
    p = Presentation(f)
    print(f, "-> slides:", len(p.slides.__iter__.__self__._sldIdLst) if False else len(list(p.slides)))
