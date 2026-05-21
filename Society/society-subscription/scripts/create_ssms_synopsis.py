from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Pt, Inches


OUTPUT = "/Users/amaanabbas/p/Society/society-subscription/SSMS_Synopsis.docx"


def set_font(paragraph, size=12, bold=False, italic=False):
    for run in paragraph.runs:
        run.font.name = "Times New Roman"
        run.font.size = Pt(size)
        run.bold = bold
        run.italic = italic


def add_heading(doc, text, size=16):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.space_before = Pt(10)
    p.paragraph_format.space_after = Pt(4)
    p.add_run(text)
    set_font(p, size=size, bold=True)
    return p


def add_body(doc, text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p.paragraph_format.first_line_indent = Inches(0.3)
    p.paragraph_format.space_after = Pt(6)
    p.paragraph_format.line_spacing = 1.5
    p.add_run(text)
    set_font(p, size=12)
    return p


def add_bullet(doc, text):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.LEFT
    p.paragraph_format.left_indent = Inches(0.3)
    p.paragraph_format.first_line_indent = Inches(0)
    p.paragraph_format.space_after = Pt(4)
    p.paragraph_format.line_spacing = 1.3
    p.add_run(f"• {text}")
    set_font(p, size=12)
    return p


doc = Document()

section = doc.sections[0]
section.top_margin = Inches(1)
section.bottom_margin = Inches(1)
section.left_margin = Inches(1)
section.right_margin = Inches(1)

title = doc.add_paragraph()
title.alignment = WD_ALIGN_PARAGRAPH.CENTER
title.paragraph_format.space_after = Pt(6)
title.add_run("SYNOPSIS")
set_font(title, size=18, bold=True)

subtitle = doc.add_paragraph()
subtitle.alignment = WD_ALIGN_PARAGRAPH.CENTER
subtitle.paragraph_format.space_after = Pt(6)
subtitle.add_run("Society Subscription Management System (SSMS)")
set_font(subtitle, size=20, bold=True)

student = doc.add_paragraph()
student.alignment = WD_ALIGN_PARAGRAPH.CENTER
student.paragraph_format.space_after = Pt(12)
student.add_run("Submitted by\nSyed Amaan Abbas\nEnrollment No. 2024-501-026")
set_font(student, size=12, bold=False)

add_heading(doc, "1. Introduction")
add_body(
    doc,
    "The Society Subscription Management System (SSMS) is a full-stack web application developed to simplify subscription and maintenance management for residential societies. Housing societies usually handle resident information, monthly billing, payment collection, and communication through manual registers, spreadsheets, or fragmented digital tools. Such practices often create delays, duplicate entries, payment confusion, and difficulty in maintaining accurate records. The proposed system addresses these problems by centralizing society operations in a role-based digital platform."
)

add_heading(doc, "2. Objective of the Project")
add_bullet(doc, "To provide a secure platform for administrators and residents using JWT-based authentication.")
add_bullet(doc, "To manage flats, residents, societies, and subscription plans in a centralized PostgreSQL database.")
add_bullet(doc, "To automate monthly billing record generation and payment tracking.")
add_bullet(doc, "To support both online payments through Razorpay and offline payment entry by admin users.")
add_bullet(doc, "To generate useful reports, summaries, and resident notifications for society operations.")

add_heading(doc, "3. Problem Statement")
add_body(
    doc,
    "In many apartment and housing societies, maintenance billing and resident communication are handled manually. This leads to fragmented records, lack of transparency in payment history, delayed follow-ups, and difficulty in monitoring dues or collections. Administrators need a structured system where society data, billing cycles, and payment events are available in one place, while residents need a simple way to view subscriptions, pay dues, and track their own account information."
)

add_heading(doc, "4. Proposed Solution")
add_body(
    doc,
    "The proposed SSMS provides separate admin and resident portals. The admin portal supports flat management, user management, subscription plan configuration, monthly record generation, payment entry, reporting, and notifications. The resident portal allows users to review subscription history, make payments, update profiles, and stay informed through notices and reminders. The system follows a modular architecture with a Next.js frontend, Express.js backend, and PostgreSQL database."
)

add_heading(doc, "5. Technology Stack")
add_bullet(doc, "Frontend: Next.js 14, React 18, Tailwind CSS")
add_bullet(doc, "Backend: Express.js, Node.js")
add_bullet(doc, "Database: PostgreSQL")
add_bullet(doc, "Authentication: JWT, bcryptjs, optional Google OAuth")
add_bullet(doc, "Payments: Razorpay")
add_bullet(doc, "Notifications: Firebase Cloud Messaging (FCM)")

add_heading(doc, "6. Major Modules")
add_bullet(doc, "Admin Authentication and Dashboard")
add_bullet(doc, "Flat and Resident Management")
add_bullet(doc, "Subscription Plan Management")
add_bullet(doc, "Monthly Billing Record Generation")
add_bullet(doc, "Online and Offline Payment Processing")
add_bullet(doc, "Reports and Analytics")
add_bullet(doc, "Resident Profile and Self-Service Features")
add_bullet(doc, "Notification and Reminder Management")

add_heading(doc, "7. Expected Outcome")
add_body(
    doc,
    "The expected outcome of the project is a practical and user-friendly system that improves billing transparency, reduces manual workload, and enhances communication between society administrators and residents. The project demonstrates the application of web development, database design, authentication, payment integration, reporting, and role-based access control in a real-world domain."
)

add_heading(doc, "8. Conclusion")
add_body(
    doc,
    "The Society Subscription Management System is designed as a meaningful software solution for digital society administration. It transforms recurring operational tasks into a structured workflow and can serve as a strong foundation for future enhancements such as mobile access, automated reminders, advanced analytics, and multi-society deployment."
)

doc.save(OUTPUT)
print(OUTPUT)
