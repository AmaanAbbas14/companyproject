from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Inches, Pt


BASE_DOC = "/Users/amaanabbas/p/Society/society-subscription/SSMS_Dissertation_Report_Society_Project_With_All_Screenshots.docx"
OUTPUT_DOC = "/Users/amaanabbas/p/Society/society-subscription/SSMS_Dissertation_Report_Society_Project_Reference_Styled.docx"
DIAGRAM_DIR = Path("/Users/amaanabbas/p/Society/society-subscription/generated-diagrams")

TIMES = "/System/Library/Fonts/Supplemental/Times New Roman.ttf"
TIMES_BOLD = "/System/Library/Fonts/Supplemental/Times New Roman Bold.ttf"


def font(path, size):
    return ImageFont.truetype(path, size)


def ensure_dir():
    DIAGRAM_DIR.mkdir(parents=True, exist_ok=True)


def draw_box(draw, box, title, lines, title_fill=(33, 44, 71), body_fill=(245, 247, 250)):
    x1, y1, x2, y2 = box
    draw.rounded_rectangle(box, radius=18, outline=(53, 69, 102), width=3, fill=body_fill)
    draw.rounded_rectangle((x1, y1, x2, y1 + 44), radius=18, outline=(53, 69, 102), width=3, fill=title_fill)
    draw.rectangle((x1, y1 + 22, x2, y1 + 44), fill=title_fill)
    draw.text((x1 + 14, y1 + 8), title, font=font(TIMES_BOLD, 24), fill="white")
    y = y1 + 60
    for line in lines:
        draw.text((x1 + 16, y), line, font=font(TIMES, 19), fill=(25, 25, 25))
        y += 28


def arrow(draw, start, end, fill=(45, 58, 92), width=3):
    draw.line([start, end], fill=fill, width=width)
    ex, ey = end
    sx, sy = start
    if abs(ex - sx) >= abs(ey - sy):
        if ex >= sx:
            pts = [(ex, ey), (ex - 12, ey - 6), (ex - 12, ey + 6)]
        else:
            pts = [(ex, ey), (ex + 12, ey - 6), (ex + 12, ey + 6)]
    else:
        if ey >= sy:
            pts = [(ex, ey), (ex - 6, ey - 12), (ex + 6, ey - 12)]
        else:
            pts = [(ex, ey), (ex - 6, ey + 12), (ex + 6, ey + 12)]
    draw.polygon(pts, fill=fill)


def save_use_case():
    img = Image.new("RGB", (1600, 1000), "white")
    draw = ImageDraw.Draw(img)
    title_f = font(TIMES_BOLD, 34)
    text_f = font(TIMES, 22)
    draw.text((500, 28), "UML Use Case Diagram - SSMS", font=title_f, fill=(19, 31, 55))

    # system boundary
    boundary = (350, 110, 1250, 920)
    draw.rounded_rectangle(boundary, radius=24, outline=(88, 103, 137), width=4)
    draw.text((640, 128), "Society Subscription Management System", font=font(TIMES_BOLD, 24), fill=(36, 53, 85))

    # actors
    draw.text((95, 220), "Administrator", font=font(TIMES_BOLD, 26), fill=(20, 20, 20))
    draw.text((1310, 220), "Resident", font=font(TIMES_BOLD, 26), fill=(20, 20, 20))
    for cx, label_x in [(150, 95), (1435, 1310)]:
        draw.ellipse((cx - 18, 280 - 48, cx + 18, 280 - 12), outline="black", width=3)
        draw.line((cx, 280 - 12, cx, 340), fill="black", width=3)
        draw.line((cx - 28, 300, cx + 28, 300), fill="black", width=3)
        draw.line((cx, 340, cx - 28, 388), fill="black", width=3)
        draw.line((cx, 340, cx + 28, 388), fill="black", width=3)

    ovals = [
        ((470, 210, 790, 270), "Admin Login"),
        ((820, 210, 1135, 270), "Resident Login"),
        ((470, 320, 790, 380), "Manage Flats"),
        ((820, 320, 1135, 380), "View Dashboard"),
        ((470, 430, 790, 490), "Manage Monthly Records"),
        ((820, 430, 1135, 490), "View Subscriptions"),
        ((470, 540, 790, 600), "Manage Plans & Reports"),
        ((820, 540, 1135, 600), "Process Online Payment"),
        ((470, 650, 790, 710), "Send Notifications"),
        ((820, 650, 1135, 710), "Update Profile / Requests"),
        ((645, 770, 960, 830), "Logout"),
    ]
    for box, label in ovals:
        draw.rounded_rectangle(box, radius=28, outline=(45, 58, 92), width=3, fill=(240, 244, 252))
        w = draw.textlength(label, font=text_f)
        draw.text(((box[0] + box[2] - w) / 2, box[1] + 16), label, font=text_f, fill=(24, 24, 24))

    # admin connections
    admin_points = [(150, 300), (150, 345), (150, 455), (150, 565), (150, 675), (150, 790)]
    target_points = [(470, 240), (470, 350), (470, 460), (470, 570), (470, 680), (645, 800)]
    for s, e in zip(admin_points, target_points):
        arrow(draw, s, e)

    # resident connections
    resident_points = [(1435, 300), (1435, 350), (1435, 460), (1435, 570), (1435, 680), (1435, 800)]
    resident_targets = [(1135, 240), (1135, 350), (1135, 460), (1135, 570), (1135, 680), (960, 800)]
    for s, e in zip(resident_points, resident_targets):
        arrow(draw, s, e)

    path = DIAGRAM_DIR / "use_case_ssms.png"
    img.save(path)
    return str(path)


def save_class_diagram():
    img = Image.new("RGB", (1700, 1050), "white")
    draw = ImageDraw.Draw(img)
    draw.text((560, 24), "UML Class Diagram - SSMS", font=font(TIMES_BOLD, 34), fill=(19, 31, 55))

    draw_box(draw, (80, 120, 420, 350), "Society", [
        "+ id: int",
        "+ name: string",
        "+ address: string",
        "+ created_at: datetime",
        "",
        "+ createSociety()",
        "+ listSocieties()",
    ])
    draw_box(draw, (500, 120, 900, 430), "Flat", [
        "+ id: int",
        "+ society_id: int",
        "+ flat_number: string",
        "+ flat_type: enum",
        "+ owner_name: string",
        "+ is_active: bool",
        "",
        "+ createFlat()",
        "+ updateFlat()",
        "+ softDeleteFlat()",
    ])
    draw_box(draw, (980, 120, 1600, 460), "User", [
        "+ id: int",
        "+ flat_id: int?",
        "+ name: string",
        "+ email: string",
        "+ phone: string",
        "+ role: resident | admin | manager",
        "",
        "+ login()",
        "+ updateProfile()",
        "+ changePassword()",
    ])
    draw_box(draw, (120, 560, 560, 880), "SubscriptionPlan", [
        "+ id: int",
        "+ flat_type: string",
        "+ amount: decimal",
        "+ effective_from: date",
        "+ effective_to: date?",
        "",
        "+ createPlan()",
        "+ editPlan()",
        "+ getApplicablePlan()",
    ])
    draw_box(draw, (650, 560, 1090, 920), "MonthlyRecord", [
        "+ id: int",
        "+ flat_id: int",
        "+ month: int",
        "+ year: int",
        "+ amount_due: decimal",
        "+ status: pending | paid",
        "",
        "+ generateMonthlyRecords()",
        "+ markPaid()",
        "+ listMonthlyRecords()",
    ])
    draw_box(draw, (1180, 560, 1600, 880), "Payment", [
        "+ id: int",
        "+ monthly_record_id: int",
        "+ amount: decimal",
        "+ mode: razorpay | cash | upi",
        "+ transaction_id: string",
        "+ paid_at: datetime",
        "",
        "+ createOrder()",
        "+ verifyPayment()",
        "+ manualPaymentEntry()",
    ])

    arrow(draw, (420, 210), (500, 210))
    draw.text((440, 180), "1 to many", font=font(TIMES, 18), fill=(40, 40, 40))
    arrow(draw, (900, 250), (980, 250))
    draw.text((915, 220), "assigned to", font=font(TIMES, 18), fill=(40, 40, 40))
    arrow(draw, (500, 680), (560, 680))
    arrow(draw, (780, 430), (780, 560))
    draw.text((794, 488), "generates", font=font(TIMES, 18), fill=(40, 40, 40))
    arrow(draw, (1090, 700), (1180, 700))
    draw.text((1110, 668), "paid by", font=font(TIMES, 18), fill=(40, 40, 40))
    arrow(draw, (560, 730), (650, 730))
    draw.text((580, 698), "amount rule", font=font(TIMES, 18), fill=(40, 40, 40))

    path = DIAGRAM_DIR / "class_diagram_ssms.png"
    img.save(path)
    return str(path)


def save_er_diagram():
    img = Image.new("RGB", (1800, 1200), "white")
    draw = ImageDraw.Draw(img)
    draw.text((620, 24), "Entity Relationship Diagram - SSMS", font=font(TIMES_BOLD, 34), fill=(19, 31, 55))

    draw_box(draw, (70, 120, 420, 340), "societies", [
        "PK id",
        "name",
        "address",
        "created_at",
    ], title_fill=(42, 83, 118))
    draw_box(draw, (520, 120, 930, 430), "flats", [
        "PK id",
        "FK society_id",
        "flat_number",
        "flat_type",
        "owner_name",
        "deleted_at",
    ], title_fill=(42, 83, 118))
    draw_box(draw, (1060, 120, 1730, 470), "users", [
        "PK id",
        "FK flat_id (nullable)",
        "name",
        "email",
        "phone",
        "role",
        "password_hash",
    ], title_fill=(42, 83, 118))
    draw_box(draw, (90, 650, 590, 950), "subscription_plans", [
        "PK id",
        "flat_type",
        "amount",
        "effective_from",
        "effective_to",
    ], title_fill=(42, 83, 118))
    draw_box(draw, (680, 650, 1170, 1020), "monthly_records", [
        "PK id",
        "FK flat_id",
        "month",
        "year",
        "amount_due",
        "status",
        "generated_at",
    ], title_fill=(42, 83, 118))
    draw_box(draw, (1280, 650, 1730, 980), "payments", [
        "PK id",
        "FK monthly_record_id",
        "amount",
        "mode",
        "transaction_id",
        "paid_at",
    ], title_fill=(42, 83, 118))

    # relationships
    arrow(draw, (420, 210), (520, 210))
    draw.text((440, 175), "1 : N", font=font(TIMES_BOLD, 18), fill=(40, 40, 40))
    draw.text((455, 205), "society contains flats", font=font(TIMES, 17), fill=(40, 40, 40))

    arrow(draw, (930, 260), (1060, 260))
    draw.text((950, 225), "1 : N", font=font(TIMES_BOLD, 18), fill=(40, 40, 40))
    draw.text((945, 255), "flat linked with users", font=font(TIMES, 17), fill=(40, 40, 40))

    arrow(draw, (810, 430), (810, 650))
    draw.text((826, 520), "1 : N", font=font(TIMES_BOLD, 18), fill=(40, 40, 40))
    draw.text((826, 548), "flat generates monthly records", font=font(TIMES, 17), fill=(40, 40, 40))

    arrow(draw, (1170, 790), (1280, 790))
    draw.text((1194, 755), "1 : N", font=font(TIMES_BOLD, 18), fill=(40, 40, 40))
    draw.text((1188, 785), "record stores payments", font=font(TIMES, 17), fill=(40, 40, 40))

    arrow(draw, (590, 740), (680, 740))
    draw.text((608, 705), "1 : N", font=font(TIMES_BOLD, 18), fill=(40, 40, 40))
    draw.text((602, 735), "plan applies by flat type", font=font(TIMES, 17), fill=(40, 40, 40))

    path = DIAGRAM_DIR / "er_diagram_ssms.png"
    img.save(path)
    return str(path)


def save_sequence_diagram():
    img = Image.new("RGB", (1800, 1100), "white")
    draw = ImageDraw.Draw(img)
    draw.text((630, 24), "Sequence Diagram - Admin Login Flow", font=font(TIMES_BOLD, 34), fill=(19, 31, 55))
    actors = [
        ("Browser Client", 190),
        ("Next.js Frontend", 560),
        ("Express API", 930),
        ("PostgreSQL DB", 1290),
        ("JWT Service", 1580),
    ]
    for label, x in actors:
        draw.rounded_rectangle((x - 110, 90, x + 110, 140), radius=18, outline=(53, 69, 102), width=3, fill=(238, 242, 250))
        w = draw.textlength(label, font=font(TIMES_BOLD, 22))
        draw.text((x - w / 2, 104), label, font=font(TIMES_BOLD, 22), fill=(22, 22, 22))
        draw.line((x, 140, x, 1000), fill=(110, 120, 145), width=2)

    steps = [
        (200, 190, 560, "1. Open /admin/login"),
        (280, 190, 560, "2. Enter email + password"),
        (360, 560, 930, "3. POST /api/admin/login"),
        (440, 930, 1290, "4. Query admin user"),
        (520, 1290, 930, "5. Return matching user"),
        (600, 930, 1580, "6. Sign JWT token"),
        (680, 1580, 930, "7. Return signed token"),
        (760, 930, 560, "8. Send auth response"),
        (840, 560, 190, "9. Redirect to dashboard"),
    ]
    for y, sx, ex, label in steps:
        arrow(draw, (sx, y), (ex, y))
        draw.text(((sx + ex) / 2 - 70, y - 26), label, font=font(TIMES, 18), fill=(20, 20, 20))

    draw.rounded_rectangle((130, 920, 1670, 1010), radius=18, outline=(85, 92, 115), width=2, fill=(247, 249, 252))
    draw.text((170, 948), "Failure path: if credentials are invalid, the Express API returns an authentication error and the frontend stays on the login page.", font=font(TIMES, 21), fill=(35, 35, 35))

    path = DIAGRAM_DIR / "sequence_diagram_ssms.png"
    img.save(path)
    return str(path)


def set_run_font(paragraph, size=12, bold=None, italic=None):
    for run in paragraph.runs:
        run.font.name = "Times New Roman"
        run.font.size = Pt(size)
        if bold is not None:
            run.bold = bold
        if italic is not None:
            run.italic = italic


def insert_picture_after(paragraph, image_path, width=Inches(6.1)):
    new_para = paragraph.insert_paragraph_before("")
    new_para.alignment = WD_ALIGN_PARAGRAPH.CENTER
    new_para.paragraph_format.space_before = Pt(6)
    new_para.paragraph_format.space_after = Pt(6)
    run = new_para.add_run()
    run.add_picture(image_path, width=width)


def style_document(doc):
    styles = doc.styles
    styles["Normal"].font.name = "Times New Roman"
    styles["Normal"].font.size = Pt(12)
    list_style = None
    for candidate in ["List Paragraph", "ListParagraph"]:
        try:
            list_style = styles[candidate]
            break
        except KeyError:
            continue
    for name, size in [("Heading 1", 20), ("Heading 2", 16), ("Heading 3", 14), ("Heading 4", 12)]:
        styles[name].font.name = "Times New Roman"
        styles[name].font.size = Pt(size)

    section_titles = {"DECLARATION", "ACKNOWLEDGEMENTS", "LIST OF ABBREVIATIONS", "LIST OF TABLES", "LIST OF FIGURES"}

    for i, p in enumerate(doc.paragraphs):
        text = p.text.strip()
        p.paragraph_format.space_before = Pt(0)
        p.paragraph_format.space_after = Pt(6)
        if i <= 12:
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            set_run_font(p, size=14)
            if i in {0, 1}:
                set_run_font(p, size=20, bold=True)
            elif i in {3, 7}:
                set_run_font(p, size=16, bold=True)
            elif i in {2, 6}:
                set_run_font(p, size=13, bold=True, italic=True)
            continue

        if text in section_titles or text.startswith("Chapter "):
            p.style = styles["Heading 1"]
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            set_run_font(p, size=20, bold=True)
        elif text.startswith(tuple(str(n) + "." for n in range(1, 20))) and len(text.split()) > 1:
            if text.count(".") >= 2 or text.startswith("12.1") or text.startswith("5.1") or text.startswith("7.1") or text.startswith("8.1") or text.startswith("10.1") or text.startswith("13.1"):
                p.style = styles["Heading 3"]
                set_run_font(p, size=14, bold=True)
            else:
                p.style = styles["Heading 2"]
                set_run_font(p, size=16, bold=True)
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
        elif text.startswith("[Figure "):
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            set_run_font(p, size=11, bold=True, italic=True)
        elif text.startswith("Table "):
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            set_run_font(p, size=11, bold=True)
        elif text.startswith("• "):
            if list_style is not None:
                p.style = list_style
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            set_run_font(p, size=12)
        else:
            p.style = styles["Normal"]
            p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
            set_run_font(p, size=12)


def main():
    ensure_dir()
    use_case = save_use_case()
    class_diagram = save_class_diagram()
    er_diagram = save_er_diagram()
    sequence_diagram = save_sequence_diagram()

    doc = Document(BASE_DOC)
    style_document(doc)

    figure_map = {
        "[Figure 5.1: UML Use Case Diagram - SSMS]": use_case,
        "[Figure 7.1: UML Class Diagram - SSMS]": class_diagram,
        "[Figure 8.1: Entity Relationship Diagram - SSMS]": er_diagram,
        "[Figure 9.1: Sequence Diagram - Admin Login Flow]": sequence_diagram,
    }
    inserted = set()
    for p in doc.paragraphs:
        key = p.text.strip()
        if key in figure_map and key not in inserted:
            insert_picture_after(p, figure_map[key])
            inserted.add(key)

    doc.save(OUTPUT_DOC)
    print(OUTPUT_DOC)


if __name__ == "__main__":
    main()
