from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_ALIGN_VERTICAL, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor


INPUT = "/Users/amaanabbas/p/Society/society-subscription/SSMS_Dissertation_Report_Society_Project.docx"
OUTPUT = "/Users/amaanabbas/p/Society/society-subscription/SSMS_Dissertation_Report_Society_Project_Neat.docx"


def set_cell_shading(cell, fill):
    tc_pr = cell._tc.get_or_add_tcPr()
    shd = tc_pr.find(qn("w:shd"))
    if shd is None:
        shd = OxmlElement("w:shd")
        tc_pr.append(shd)
    shd.set(qn("w:fill"), fill)


def set_table_borders(table, color="BFC7D5", size="8"):
    tbl = table._tbl
    tbl_pr = tbl.tblPr
    borders = tbl_pr.find(qn("w:tblBorders"))
    if borders is None:
        borders = OxmlElement("w:tblBorders")
        tbl_pr.append(borders)
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        element = borders.find(qn(f"w:{edge}"))
        if element is None:
            element = OxmlElement(f"w:{edge}")
            borders.append(element)
        element.set(qn("w:val"), "single")
        element.set(qn("w:sz"), size)
        element.set(qn("w:space"), "0")
        element.set(qn("w:color"), color)


def configure_page(section):
    section.page_width = Inches(8.27)
    section.page_height = Inches(11.69)
    section.top_margin = Inches(1)
    section.bottom_margin = Inches(1)
    section.left_margin = Inches(1)
    section.right_margin = Inches(1)


def style_runs(paragraph, font_name="Times New Roman", font_size=Pt(12), bold=None, italic=None, color=None):
    for run in paragraph.runs:
        run.font.name = font_name
        run._element.rPr.rFonts.set(qn("w:eastAsia"), font_name)
        run.font.size = font_size
        if bold is not None:
            run.bold = bold
        if italic is not None:
            run.italic = italic
        if color is not None:
            run.font.color.rgb = color


def is_page_marker(text):
    return text.startswith("Page ")


def is_header_line(text):
    return text == "Society Subscription Management System (SSMS) — Project Report"


def is_chapter_heading(text):
    return text.startswith("Chapter ")


def is_subheading(text):
    prefixes = ("3.", "5.", "7.", "8.", "10.", "12.", "13.")
    return any(text.startswith(prefix) for prefix in prefixes) and len(text.split()) > 1


def is_section_title(text):
    titles = {
        "DECLARATION",
        "ACKNOWLEDGEMENTS",
        "LIST OF ABBREVIATIONS",
        "LIST OF TABLES",
        "LIST OF FIGURES",
    }
    return text in titles


def is_cover_line(index, text):
    return index <= 12 and bool(text)


def is_caption(text):
    return text.startswith("Table ") or text.startswith("[Figure ")


def is_bullet(text):
    return text.startswith("• ")


def is_numbered_point(text):
    parts = text.split(".", 1)
    return len(parts) == 2 and parts[0].isdigit()


doc = Document(INPUT)

for section in doc.sections:
    configure_page(section)

styles = doc.styles
normal = styles["Normal"]
normal.font.name = "Times New Roman"
normal._element.rPr.rFonts.set(qn("w:eastAsia"), "Times New Roman")
normal.font.size = Pt(12)

for i, paragraph in enumerate(doc.paragraphs):
    text = paragraph.text.strip()
    pf = paragraph.paragraph_format
    pf.space_before = Pt(0)
    pf.space_after = Pt(6)
    pf.line_spacing = 1.5
    pf.first_line_indent = Inches(0.3)
    pf.left_indent = Inches(0)
    pf.right_indent = Inches(0)
    paragraph.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    style_runs(paragraph)

    if not text:
        pf.space_after = Pt(0)
        pf.first_line_indent = Inches(0)
        continue

    if is_cover_line(i, text):
        paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
        pf.first_line_indent = Inches(0)
        pf.line_spacing = 1.15
        pf.space_after = Pt(8)
        size = Pt(12)
        bold = False
        color = RGBColor(0x20, 0x2C, 0x39)
        if i == 0:
            size = Pt(18)
            bold = True
        elif i == 1:
            size = Pt(16)
            bold = True
        elif text in {"Submitted by", "Under the supervision of"}:
            size = Pt(12)
            bold = True
        elif i in {3, 4, 7, 8, 10, 11, 12}:
            size = Pt(13)
            bold = i in {3, 7, 10, 12}
        style_runs(paragraph, font_size=size, bold=bold, color=color)
        continue

    if is_page_marker(text):
        paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
        pf.first_line_indent = Inches(0)
        pf.line_spacing = 1.0
        pf.space_before = Pt(12)
        pf.space_after = Pt(0)
        style_runs(paragraph, font_size=Pt(10), italic=True, color=RGBColor(0x66, 0x66, 0x66))
        continue

    if is_header_line(text):
        paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
        pf.first_line_indent = Inches(0)
        pf.line_spacing = 1.0
        pf.space_after = Pt(8)
        style_runs(paragraph, font_size=Pt(10), bold=True, color=RGBColor(0x2B, 0x3A, 0x4A))
        continue

    if is_section_title(text):
        paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
        pf.first_line_indent = Inches(0)
        pf.space_before = Pt(18)
        pf.space_after = Pt(12)
        pf.line_spacing = 1.15
        style_runs(paragraph, font_size=Pt(15), bold=True, color=RGBColor(0x18, 0x2A, 0x3A))
        continue

    if is_chapter_heading(text):
        paragraph.alignment = WD_ALIGN_PARAGRAPH.LEFT
        pf.first_line_indent = Inches(0)
        pf.space_before = Pt(18)
        pf.space_after = Pt(10)
        pf.line_spacing = 1.15
        style_runs(paragraph, font_size=Pt(15), bold=True, color=RGBColor(0x16, 0x33, 0x55))
        continue

    if text == "Society Subscription Management System (SSMS)":
        paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
        pf.first_line_indent = Inches(0)
        pf.space_after = Pt(12)
        pf.line_spacing = 1.15
        style_runs(paragraph, font_size=Pt(14), bold=True, color=RGBColor(0x24, 0x24, 0x24))
        continue

    if is_subheading(text):
        paragraph.alignment = WD_ALIGN_PARAGRAPH.LEFT
        pf.first_line_indent = Inches(0)
        pf.space_before = Pt(10)
        pf.space_after = Pt(6)
        pf.line_spacing = 1.15
        style_runs(paragraph, font_size=Pt(12), bold=True, color=RGBColor(0x1F, 0x3F, 0x5B))
        continue

    if is_caption(text):
        paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
        pf.first_line_indent = Inches(0)
        pf.space_before = Pt(8)
        pf.space_after = Pt(8)
        pf.line_spacing = 1.0
        style_runs(paragraph, font_size=Pt(11), bold=True, italic=True, color=RGBColor(0x55, 0x55, 0x55))
        continue

    if is_bullet(text):
        paragraph.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        pf.first_line_indent = Inches(0)
        pf.left_indent = Inches(0.3)
        pf.space_after = Pt(4)
        pf.line_spacing = 1.3
        style_runs(paragraph, font_size=Pt(11))
        continue

    if is_numbered_point(text):
        paragraph.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        pf.first_line_indent = Inches(0)
        pf.left_indent = Inches(0.2)
        pf.space_after = Pt(4)
        pf.line_spacing = 1.3
        style_runs(paragraph, font_size=Pt(11))
        continue

    if text.startswith("Date:") or text.startswith("Place:") or text.startswith("Signature:") or text.startswith("Name:"):
        paragraph.alignment = WD_ALIGN_PARAGRAPH.LEFT
        pf.first_line_indent = Inches(0)
        pf.space_before = Pt(6)
        pf.space_after = Pt(4)
        pf.line_spacing = 1.0
        style_runs(paragraph, font_size=Pt(11))
        continue

for table in doc.tables:
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = True
    set_table_borders(table)
    for r_idx, row in enumerate(table.rows):
        for cell in row.cells:
            cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            for paragraph in cell.paragraphs:
                paragraph.paragraph_format.space_before = Pt(0)
                paragraph.paragraph_format.space_after = Pt(2)
                paragraph.paragraph_format.line_spacing = 1.1
                paragraph.paragraph_format.first_line_indent = Inches(0)
                paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER if r_idx == 0 else WD_ALIGN_PARAGRAPH.LEFT
                style_runs(paragraph, font_size=Pt(10), bold=(r_idx == 0))
        if r_idx == 0:
            for cell in row.cells:
                set_cell_shading(cell, "DCE6F1")

doc.save(OUTPUT)
print(OUTPUT)
