from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Inches, Pt


INPUT = "/Users/amaanabbas/p/Society/society-subscription/SSMS_Dissertation_Report_Society_Project_Fixed.docx"
OUTPUT = "/Users/amaanabbas/p/Society/society-subscription/SSMS_Dissertation_Report_Society_Project_With_All_Screenshots.docx"

SHOT_13_2 = "/Users/amaanabbas/Downloads/Screenshot 2026-05-18 at 1.43.06 AM.png"
SHOT_13_3 = "/Users/amaanabbas/Downloads/Screenshot 2026-05-18 at 1.43.21 AM.png"
SHOT_13_4 = "/Users/amaanabbas/Downloads/Screenshot 2026-05-18 at 1.43.30 AM.png"
SHOT_13_5 = "/Users/amaanabbas/Downloads/Screenshot 2026-05-18 at 1.44.05 AM.png"
SHOT_13_6 = "/Users/amaanabbas/Downloads/Screenshot 2026-05-18 at 1.44.12 AM.png"
SHOT_13_7 = "/Users/amaanabbas/Downloads/Screenshot 2026-05-18 at 1.44.54 AM.png"


def delete_paragraph(paragraph):
    element = paragraph._element
    parent = element.getparent()
    parent.remove(element)


def add_text_before(anchor, text, align=WD_ALIGN_PARAGRAPH.LEFT, bold=False, italic=False, size=12):
    paragraph = anchor.insert_paragraph_before(text)
    paragraph.alignment = align
    paragraph.paragraph_format.first_line_indent = 0
    paragraph.paragraph_format.space_before = Pt(6)
    paragraph.paragraph_format.space_after = Pt(6)
    paragraph.paragraph_format.line_spacing = 1.15 if align != WD_ALIGN_PARAGRAPH.JUSTIFY else 1.5
    for run in paragraph.runs:
        run.font.name = "Times New Roman"
        run.font.size = Pt(size)
        run.bold = bold
        run.italic = italic
    return paragraph


doc = Document(INPUT)

# Remove the old placeholder screenshot subsections after 13.1 so we can rebuild the chapter cleanly.
start = None
end = None
for i, paragraph in enumerate(doc.paragraphs):
    text = paragraph.text.strip()
    if text == "13.2 Admin Dashboard":
        start = i
    if text == "Chapter 14: Conclusion":
        end = i
        break

if start is not None and end is not None:
    for paragraph in list(doc.paragraphs[start:end]):
        delete_paragraph(paragraph)

# Find the Chapter 14 paragraph again after deletion.
chapter14 = None
for paragraph in doc.paragraphs:
    if paragraph.text.strip() == "Chapter 14: Conclusion":
        chapter14 = paragraph
        break

if chapter14 is None:
    raise RuntimeError("Could not find Chapter 14 anchor paragraph")

image_sections = [
    (
        "13.2 Admin Dashboard",
        "[Figure 13.2: Admin Dashboard at /admin/dashboard]",
        "The admin dashboard presents the platform summary in a single operational view. It combines collection metrics, flat coverage, pending bills, device reach, and trend-oriented cards so that the society administrator can understand current performance without navigating across multiple modules.",
        SHOT_13_2,
    ),
    (
        "13.3 Flats Management Page",
        "[Figure 13.3: Flats Management Screen at /admin/flats]",
        "The flats page is designed for day-to-day housing directory management. It allows the administrator to review occupancy status, maintain the flat directory, search and filter entries, and control assignment visibility for residents and units.",
        SHOT_13_3,
    ),
    (
        "13.4 Subscription Plans Page",
        "[Figure 13.4: Subscription Plans Screen at /admin/subscriptions]",
        "The subscription plans page is used to manage pricing rules for different flat types. It supports adding new plans with effective date ranges while preserving older pricing rows, which helps maintain accurate monthly billing history when charges change over time.",
        SHOT_13_4,
    ),
    (
        "13.5 Notifications Page",
        "[Figure 13.5: Notifications Screen at /admin/notifications]",
        "The notifications page acts as the resident communication hub of the application. From this screen, the administrator can compose announcements, choose whether to target all residents or selected users, and review the recent notification workflow for outreach tasks.",
        SHOT_13_5,
    ),
    (
        "13.6 Admin Profile Page",
        "[Figure 13.6: Admin Profile Screen at /admin/profile]",
        "The admin profile page centralizes staff settings and control information. It supports profile updates, role visibility, security operations, and administrative identity management so that the application remains usable for multi-role society workflows.",
        SHOT_13_6,
    ),
    (
        "13.7 Resident Profile Page",
        "[Figure 13.7: Resident Profile Screen at /profile]",
        "The resident profile page works as a self-service panel for the resident user. It includes profile editing, request handling context, and downloadable payment statement visibility so that residents can manage their own information and understand their account status more clearly.",
        SHOT_13_7,
    ),
]

units = []
for heading, caption, description, image_path in image_sections:
    units.extend([
        ("heading", heading),
        ("caption", caption),
        ("image", image_path),
        ("description", description),
    ])

for unit_type, payload in reversed(units):
    if unit_type == "heading":
        add_text_before(chapter14, payload, align=WD_ALIGN_PARAGRAPH.LEFT, bold=True, size=12)
    elif unit_type == "caption":
        add_text_before(chapter14, payload, align=WD_ALIGN_PARAGRAPH.CENTER, bold=True, italic=True, size=11)
    elif unit_type == "image":
        image_paragraph = chapter14.insert_paragraph_before("")
        image_paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
        image_paragraph.paragraph_format.space_before = Pt(6)
        image_paragraph.paragraph_format.space_after = Pt(6)
        run = image_paragraph.add_run()
        run.add_picture(payload, width=Inches(6.4))
    elif unit_type == "description":
        add_text_before(chapter14, payload, align=WD_ALIGN_PARAGRAPH.JUSTIFY, size=12)

# Refresh the list of figures table.
figures = [
    ("Figure 5.1", "UML Use Case Diagram - SSMS", "-"),
    ("Figure 7.1", "UML Class Diagram - SSMS", "-"),
    ("Figure 8.1", "Entity Relationship Diagram - SSMS", "-"),
    ("Figure 9.1", "Sequence Diagram - Admin Login Flow", "-"),
    ("Figure 13.1", "Society Landing Page", "-"),
    ("Figure 13.2", "Admin Dashboard", "-"),
    ("Figure 13.3", "Flats Management Screen", "-"),
    ("Figure 13.4", "Subscription Plans Screen", "-"),
    ("Figure 13.5", "Notifications Screen", "-"),
    ("Figure 13.6", "Admin Profile Screen", "-"),
    ("Figure 13.7", "Resident Profile Screen", "-"),
]

figure_table = doc.tables[2]
while len(figure_table.rows) < len(figures) + 1:
    figure_table.add_row()

for row_idx, row in enumerate(figure_table.rows):
    if row_idx == 0:
        row.cells[0].text = "Figure No."
        row.cells[1].text = "Title"
        row.cells[2].text = "Page No."
        continue
    figure_idx = row_idx - 1
    if figure_idx < len(figures):
        row.cells[0].text = figures[figure_idx][0]
        row.cells[1].text = figures[figure_idx][1]
        row.cells[2].text = figures[figure_idx][2]
    else:
        row.cells[0].text = ""
        row.cells[1].text = ""
        row.cells[2].text = ""

doc.save(OUTPUT)
print(OUTPUT)
