"""Merge slide PDFs into the final submission PDF(s).

Outputs:
- Ankit_Rewar_23B2176_Growth_Strategy.pdf           (3 pages — assignment-required deck)
- Ankit_Rewar_23B2176_Growth_Strategy_with_story.pdf (4 pages — includes the AI appendix)
"""
import pymupdf

meta = {
    "title": "RISA Growth APM Assignment - Ankit Rewar (23B2176)",
    "author": "Ankit Rewar (23B2176)",
}

out = pymupdf.open()
for i in (1, 2, 3):
    src = pymupdf.open(f"slides/slide{i}.pdf")
    out.insert_pdf(src)
    src.close()
out.set_metadata(meta)
out.save("Ankit_Rewar_23B2176_Growth_Strategy.pdf", deflate=True)
out.close()

out4 = pymupdf.open()
for i in (1, 2, 3, 4):
    src = pymupdf.open(f"slides/slide{i}.pdf")
    out4.insert_pdf(src)
    src.close()
out4.set_metadata(meta)
out4.save("Ankit_Rewar_23B2176_Growth_Strategy_with_story.pdf", deflate=True)
out4.close()

for f in ("Ankit_Rewar_23B2176_Growth_Strategy.pdf", "Ankit_Rewar_23B2176_Growth_Strategy_with_story.pdf"):
    d = pymupdf.open(f)
    print(f, "- pages:", d.page_count)
    d.close()

