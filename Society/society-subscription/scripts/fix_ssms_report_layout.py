from docx import Document
from docx.enum.text import WD_BREAK, WD_ALIGN_PARAGRAPH
from docx.shared import Inches, Pt


INPUT = "/Users/amaanabbas/p/Society/society-subscription/SSMS_Dissertation_Report_Society_Project_Final.docx"
OUTPUT = "/Users/amaanabbas/p/Society/society-subscription/SSMS_Dissertation_Report_Society_Project_Fixed.docx"

FAKE_HEADER = "Society Subscription Management System (SSMS) — Project Report"
PAGE_START_TITLES = {
    "DECLARATION",
    "ACKNOWLEDGEMENTS",
    "LIST OF ABBREVIATIONS",
    "LIST OF TABLES",
    "LIST OF FIGURES",
}


def delete_paragraph(paragraph):
    element = paragraph._element
    parent = element.getparent()
    parent.remove(element)


doc = Document(INPUT)

# Remove the fake repeated header lines that were previously used as page markers.
for paragraph in list(doc.paragraphs):
    if paragraph.text.strip() == FAKE_HEADER:
        delete_paragraph(paragraph)

# Add real page breaks before front-matter sections and chapter starts.
for idx, paragraph in enumerate(doc.paragraphs):
    text = paragraph.text.strip()
    if not text:
        continue
    if text in PAGE_START_TITLES or text.startswith("Chapter "):
        if idx == 0:
            continue
        prev = doc.paragraphs[idx - 1]
        prev_text = prev.text.strip()
        if not prev.runs:
            prev.add_run()
        # Avoid stacking duplicate page breaks if the previous paragraph already has one.
        if "lastRenderedPageBreak" not in prev._p.xml and "w:br w:type=\"page\"" not in prev._p.xml:
            prev.runs[-1].add_break(WD_BREAK.PAGE)

# Rebalance the cover page so it stays visually separate.
for i, paragraph in enumerate(doc.paragraphs[:13]):
    text = paragraph.text.strip()
    if not text:
        continue
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    paragraph.paragraph_format.first_line_indent = Inches(0)
    paragraph.paragraph_format.left_indent = Inches(0)
    paragraph.paragraph_format.right_indent = Inches(0)
    paragraph.paragraph_format.line_spacing = 1.15
    if i == 0:
        paragraph.paragraph_format.space_before = Pt(12)
        paragraph.paragraph_format.space_after = Pt(8)
    elif i == 1:
        paragraph.paragraph_format.space_after = Pt(16)
    elif text in {"Submitted by", "Under the supervision of"}:
        paragraph.paragraph_format.space_before = Pt(10)
        paragraph.paragraph_format.space_after = Pt(6)
    else:
        paragraph.paragraph_format.space_after = Pt(4)

doc.save(OUTPUT)
print(OUTPUT)
