"""Render README.md to a PDF (for the submission Drive folder) via marked + Chrome."""
import subprocess, json, os, re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

# 1) markdown -> HTML body using marked from CDN inside the template (no npm needed)
md = open(os.path.join(ROOT, "festival-growth-center", "README.md"), encoding="utf-8").read()

# strip the screenshot markdown image (we keep docs/ image out of the PDF)
md = re.sub(r"!\[.*?\]\(.*?\)", "", md)

template = open(os.path.join(HERE, "readme_template.html"), encoding="utf-8").read()
html = template.replace("{{BODY}}", '<div id="c">Loading…</div>\n<script src="https://cdn.jsdelivr.net/npm/marked/marked.min.js"></script>\n<script>\ndocument.getElementById("c").innerHTML = marked.parse(' + json.dumps(md) + ');\n</script>')

tmp_html = os.path.join(HERE, "readme_render.html")
open(tmp_html, "w", encoding="utf-8").write(html)

chrome = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
subprocess.run([chrome, "--headless=new", "--disable-gpu", "--no-pdf-header-footer",
                "--virtual-time-budget=8000",
                f"--print-to-pdf={os.path.join(ROOT, 'submission', '03_README.pdf')}",
                tmp_html], check=True)
print("rendered submission/03_README.pdf")
