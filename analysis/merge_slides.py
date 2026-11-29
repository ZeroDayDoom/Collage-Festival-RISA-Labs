"""Merge the 3 slide PDFs into the final submission PDF."""
import pymupdf

out = pymupdf.open()
for i in (1, 2, 3):
    src = pymupdf.open(f"slides/slide{i}.pdf")
    out.insert_pdf(src)
    src.close()
out.set_metadata({
    "title": "RISA Growth APM Assignment - Ankit Rewar (23B2176)",
    "author": "Ankit Rewar (23B2176)",
})
out.save("Ankit_Rewar_23B2176_Growth_Strategy.pdf", deflate=True)
out.close()
d = pymupdf.open("Ankit_Rewar_23B2176_Growth_Strategy.pdf")
print("FINAL PDF OK - pages:", d.page_count)
