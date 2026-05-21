from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.shared import Inches, Pt


INPUT = "/Users/amaanabbas/p/Society/society-subscription/SSMS_Dissertation_Report_Society_Project_Neat.docx"
OUTPUT = "/Users/amaanabbas/p/Society/society-subscription/SSMS_Dissertation_Report_Society_Project_Final.docx"
IMAGE = "/Users/amaanabbas/Desktop/Screenshot 2026-05-18 at 1.42.10 AM.png"


def delete_paragraph(paragraph):
    element = paragraph._element
    parent = element.getparent()
    parent.remove(element)


def insert_paragraph_after(paragraph, text="", style=None):
    new_p = OxmlElement("w:p")
    paragraph._p.addnext(new_p)
    new_para = paragraph._parent.add_paragraph()
    new_para._p.getparent().remove(new_para._p)
    new_p.addnext(new_para._p)
    if text:
        new_para.add_run(text)
    if style:
        new_para.style = style
    return new_para


doc = Document(INPUT)

# Remove visible page-number lines.
for paragraph in list(doc.paragraphs):
    if paragraph.text.strip().startswith("Page "):
        delete_paragraph(paragraph)

# Strengthen a few core sections so the report feels fuller.
replacements = {
    'The project is titled "Society Subscription Management System (SSMS)". It is a full-stack web application developed using Next.js for the frontend, Express.js for the backend, and PostgreSQL for persistent storage. The system helps housing societies manage flats, residents, subscription plans, monthly billing records, payment collection, reports, and resident notifications through dedicated admin and resident portals.':
        'The project is titled "Society Subscription Management System (SSMS)". It is a full-stack web application developed using Next.js for the frontend, Express.js for the backend, and PostgreSQL for persistent storage. The system helps housing societies manage flats, residents, subscription plans, monthly billing records, payment collection, reports, and resident notifications through dedicated admin and resident portals. The implementation focuses on practical day-to-day society operations, so the report reflects real modules such as admin reporting, resident payment visibility, reminders, monthly record generation, and controlled access for different user roles.',
    'Residential societies handle recurring maintenance billing, payment collection, resident communication, and record keeping every month. When these activities are managed through paper registers, spreadsheets, or disconnected tools, delays, duplication, and errors become common. A computerized Society Subscription Management System addresses these problems by centralizing operations and giving stakeholders role-based access to accurate information.':
        'Residential societies handle recurring maintenance billing, payment collection, resident communication, and record keeping every month. When these activities are managed through paper registers, spreadsheets, or disconnected tools, delays, duplication, and errors become common. A computerized Society Subscription Management System addresses these problems by centralizing operations and giving stakeholders role-based access to accurate information. In this project, the emphasis is not only on storing data, but also on reducing operational friction by making collections, reports, reminders, and payment tracking easier for both administrators and residents.',
    'The Society Subscription Management System (SSMS) is a full-stack web application designed for apartment and housing society administration. It provides an admin portal for operational tasks and a resident portal for self-service actions such as checking dues, viewing history, and making payments. The application is built with a modular architecture and uses:':
        'The Society Subscription Management System (SSMS) is a full-stack web application designed for apartment and housing society administration. It provides an admin portal for operational tasks and a resident portal for self-service actions such as checking dues, viewing history, and making payments. The application is built with a modular architecture so that authentication, records, notifications, reporting, and payment workflows remain separated and maintainable. This makes the project suitable both as an academic submission and as a base for future real-world deployment. The application uses:',
    'The Society Subscription Management System addresses these issues by offering a centralized, role-based, web-accessible platform with persistent database storage, monthly billing workflows, payment verification, reporting, and notification support.':
        'The Society Subscription Management System addresses these issues by offering a centralized, role-based, web-accessible platform with persistent database storage, monthly billing workflows, payment verification, reporting, and notification support. It also improves traceability by keeping billing records, payment states, and resident-facing information aligned across the admin and resident portals.',
    'This chapter contains representative screens of the Society Subscription Management System.':
        'This chapter contains representative screens of the Society Subscription Management System. These interfaces demonstrate the visual design, navigation structure, and operational clarity of the platform across its main user journeys.',
    'The project follows a modular architecture with Next.js pages and components on the frontend, Express routes/controllers/services on the backend, and PostgreSQL as the persistent data layer. Additional integrations such as Razorpay, Firebase, PDF generation, and AI-assisted features extend the project beyond a basic CRUD application.':
        'The project follows a modular architecture with Next.js pages and components on the frontend, Express routes/controllers/services on the backend, and PostgreSQL as the persistent data layer. Additional integrations such as Razorpay, Firebase, PDF generation, and AI-assisted features extend the project beyond a basic CRUD application. From a software engineering perspective, the project demonstrates authentication, database design, reporting flows, external API integration, and multi-role user experience design within a single coherent application.',
}

for paragraph in doc.paragraphs:
    text = paragraph.text.strip()
    if text in replacements:
        paragraph.text = replacements[text]
        for run in paragraph.runs:
            run.font.name = "Times New Roman"
            run.font.size = Pt(12)

# Update screenshot section to match the provided image.
for paragraph in doc.paragraphs:
    text = paragraph.text.strip()
    if text == "13.1 Admin Login Page":
        paragraph.text = "13.1 Society Landing Page"
    elif text == "[Figure 13.1: Admin Login Page at /admin/login] The admin login screen provides fields for email and password and forwards valid credentials to the protected admin area using JWT-based access control.":
        paragraph.text = "[Figure 13.1: Society Landing Page at /] The landing page presents the overall purpose of the platform and clearly separates the admin and resident entry points. It highlights monthly dues management, reporting, notifications, and the structured workflow used across the application."
        image_paragraph = insert_paragraph_after(paragraph)
        image_paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = image_paragraph.add_run()
        run.add_picture(IMAGE, width=Inches(6.4))
        caption_paragraph = insert_paragraph_after(
            image_paragraph,
            "The homepage establishes the visual identity of the SSMS and communicates the two-sided platform model: an operations-focused admin portal and a clarity-focused resident portal.",
        )
        caption_paragraph.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        caption_paragraph.paragraph_format.first_line_indent = Inches(0.3)
        break

# Update list of figures to reflect the inserted landing page screenshot.
figures_table = doc.tables[2]
if len(figures_table.rows) > 1 and len(figures_table.rows[1].cells) > 1:
    figures_table.rows[1].cells[1].text = "Society Landing Page"

doc.save(OUTPUT)
print(OUTPUT)
