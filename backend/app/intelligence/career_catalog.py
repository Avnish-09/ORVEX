"""ORVEX's versioned, India-first career catalog.

Role labels and sector structure are grounded in official Indian references. The
summaries, skill exploration tags, and suggested adjacent paths are ORVEX-authored
planning aids, not official eligibility rules or labour-market claims.
"""
from __future__ import annotations

from difflib import SequenceMatcher

CATALOG_VERSION = "india-careers-2026.1"
REVIEWED_AT = "2026-11-30"
COUNTRY_CODE = "IN"

SOURCES = {
    "ncs_nco_2015": {
        "title": "National Classification of Occupations 2015, Volume II-A",
        "publisher": "National Career Service, Ministry of Labour and Employment",
        "url": "https://www.ncs.gov.in/Documents/National%20Classification%20of%20Occupations%20_Vol%20II-A-%202015.pdf",
        "supports": "Indian occupational families, role labels and occupational descriptions; edition is 2015.",
    },
    "ncs_accountant": {
        "title": "Accountant career information, NCO 2411.0100",
        "publisher": "National Career Service, Ministry of Labour and Employment",
        "url": "https://www.ncs.gov.in/content-repository/Lists/NCO%20Job%20Roles/attachments/4271/2411.0100.pdf",
        "supports": "The NCS role page gives an explicitly indicative accountant progression example.",
    },
    "nqr": {
        "title": "National Qualification Register",
        "publisher": "National Council for Vocational Education and Training",
        "url": "https://nqr.gov.in/qualifications-search",
        "supports": "Searchable Indian qualification records, NSQF levels, eligibility criteria and recorded progression where a matching qualification exists.",
    },
    "nsdc_sectors": {
        "title": "Sector Skill Councils",
        "publisher": "National Skill Development Corporation",
        "url": "https://nsdcindia.org/sector-skill-councils",
        "supports": "Indian sector grouping and skills-sector context.",
    },
    "ncs_career_info": {
        "title": "Career Information",
        "publisher": "National Career Service, Ministry of Labour and Employment",
        "url": "https://www.ncs.gov.in/",
        "supports": "NCS career-service portal context; individual role information may differ in freshness and completeness.",
    },
}


def _career(
    id: str, name: str, sector: str, family: str, aliases: tuple[str, ...],
    summary: str, skills: tuple[str, ...], education: tuple[str, ...],
    adjacent: tuple[str, ...] = (), *, regulated: str | None = None,
    source_ids: tuple[str, ...] = ("ncs_nco_2015", "ncs_career_info", "nqr", "nsdc_sectors"),
) -> dict:
    return {
        "id": id, "country_code": COUNTRY_CODE, "name": name,
        "sector": sector, "family": family, "aliases": list(aliases),
        "summary": summary, "skills_to_explore": list(skills),
        "education_routes": list(education), "adjacent_directions": list(adjacent),
        "regulatory_note": regulated,
        "source_refs": [SOURCES[source_id] | {"id": source_id} for source_id in source_ids],
        "source_ids": list(source_ids),
        "data_basis": "ORVEX-curated; occupational context linked to Indian government sources",
        "catalog_version": CATALOG_VERSION, "reviewed_at": REVIEWED_AT,
    }


# Skills here are exploration topics, not mandatory or verified hiring requirements.
# Education routes are examples; eligibility varies by employer, institution and regulator.
CAREERS: tuple[dict, ...] = (
    _career("software-developer", "Software Developer", "Technology", "Software and platforms", ("software engineer", "sde", "application developer", "junior software developer"), "Design, implement, test and maintain software as part of a product or service team.", ("python", "javascript", "git", "testing", "databases"), ("B.E./B.Tech, B.Sc, BCA or another relevant route; demonstrated projects can also matter.",), ("backend-developer", "frontend-developer", "qa-engineer")),
    _career("frontend-developer", "Frontend Developer", "Technology", "Software and platforms", ("web developer", "ui developer", "react developer"), "Build the browser-facing parts of digital products, including accessible interfaces and their connection to application services.", ("javascript", "typescript", "react", "html-css", "accessibility"), ("Computing or design-related degree/diploma, or a portfolio-led route."), ("software-developer", "product-designer")),
    _career("backend-developer", "Backend Developer", "Technology", "Software and platforms", ("server-side developer", "api developer"), "Build application services, APIs and data workflows that support digital products.", ("python", "java", "api-design", "databases", "testing"), ("Computing or engineering degree/diploma, or a portfolio-led route."), ("software-developer", "cloud-support-engineer")),
    _career("qa-engineer", "Quality Assurance Engineer", "Technology", "Software and platforms", ("software tester", "test engineer", "automation tester"), "Assess software behaviour through planned tests, defect analysis and, where appropriate, test automation.", ("testing", "python", "javascript", "communication", "git"), ("Computing, engineering or another relevant degree/diploma; entry routes vary."), ("software-developer", "business-analyst")),
    _career("data-analyst", "Data Analyst", "Technology", "Data and analytics", ("business analyst", "analytics analyst", "reporting analyst"), "Prepare and examine data, then communicate findings for a defined organisational question.", ("sql", "data-analysis", "excel", "statistics", "data-visualization"), ("Relevant undergraduate degree or diploma; portfolios can demonstrate applied analysis."), ("business-analyst", "data-scientist")),
    _career("data-scientist", "Data Scientist", "Technology", "Data and analytics", ("applied data scientist",), "Use statistical analysis and computational methods to investigate data questions and evaluate models.", ("python", "statistics", "machine-learning", "sql", "data-analysis"), ("Quantitative, computing or domain degree; advanced study is common for research-heavy work."), ("data-analyst", "machine-learning-engineer")),
    _career("machine-learning-engineer", "Machine Learning Engineer", "Technology", "Data and analytics", ("ml engineer", "ai engineer"), "Develop and evaluate software systems that use machine-learning models, with attention to data and deployment constraints.", ("python", "machine-learning", "statistics", "testing", "cloud-computing"), ("Computing, engineering or quantitative study; practical model and software work helps demonstrate preparation."), ("software-developer", "data-scientist")),
    _career("cybersecurity-analyst", "Cybersecurity Analyst", "Technology", "Infrastructure and security", ("security analyst", "information security analyst", "soc analyst"), "Help identify, investigate and reduce information-security risks in systems and operations.", ("cybersecurity", "networking", "linux", "communication"), ("Computing or engineering study; relevant supervised labs and certifications may be useful."), ("network-engineer", "cloud-support-engineer")),
    _career("cloud-support-engineer", "Cloud Support Engineer", "Technology", "Infrastructure and security", ("cloud engineer", "cloud operations associate"), "Support the configuration, reliability and operation of hosted computing services.", ("cloud-computing", "linux", "networking", "python", "communication"), ("Computing/engineering degree or diploma; hands-on labs can evidence foundational practice."), ("backend-developer", "cybersecurity-analyst")),
    _career("network-engineer", "Network Engineer", "Technology", "Infrastructure and security", ("network administrator", "network support engineer"), "Configure, monitor and troubleshoot computer networks and connected services.", ("networking", "linux", "cybersecurity", "communication"), ("Computing, electronics or telecommunications study; role-specific credentials vary by employer."), ("cloud-support-engineer", "cybersecurity-analyst")),
    _career("product-designer", "Product Designer", "Technology", "Product and design", ("ux designer", "ui ux designer", "digital product designer"), "Research user needs and shape the structure, interactions and visual behaviour of digital products.", ("ux-design", "user-research", "visual-design", "communication"), ("Design, human-computer interaction or related study; portfolio evidence is commonly used."), ("user-researcher", "frontend-developer")),
    _career("user-researcher", "User Researcher", "Technology", "Product and design", ("ux researcher", "design researcher"), "Plan and conduct research with users, then communicate evidence to inform product decisions.", ("user-research", "research-methods", "communication", "data-analysis"), ("Design, psychology, social science or related study; methods and ethics matter."), ("product-designer", "business-analyst")),
    _career("product-manager", "Product Manager", "Technology", "Product and design", ("digital product manager", "pm"), "Coordinate product direction by clarifying user problems, priorities, constraints and outcomes with a cross-functional team.", ("product-management", "business-analysis", "communication", "data-analysis", "project-management"), ("Multiple academic routes; product or domain evidence can support entry."), ("business-analyst", "project-coordinator")),
    _career("business-analyst", "Business Analyst", "Business and operations", "Analysis and planning", ("requirements analyst", "process analyst"), "Clarify business needs and translate them into structured requirements, process changes or measurable questions.", ("business-analysis", "communication", "data-analysis", "excel", "project-management"), ("Business, computing, engineering or domain-related study; requirements vary."), ("product-manager", "data-analyst")),
    _career("accountant", "Accountant", "Finance", "Accounting and assurance", ("accounts executive", "junior accountant", "assistant accountant"), "Maintain and interpret financial records and support reporting and control processes.", ("accounting", "excel", "bookkeeping", "tax-compliance", "communication"), ("Commerce or accounting study; professional accounting designations have separate examinations and rules."), ("financial-analyst", "auditor"), source_ids=("ncs_accountant", "ncs_nco_2015", "nqr", "nsdc_sectors")),
    _career("auditor", "Audit Associate", "Finance", "Accounting and assurance", ("audit associate", "internal audit analyst"), "Examine records and processes against a defined audit scope and document findings for review.", ("auditing", "accounting", "excel", "communication", "data-analysis"), ("Commerce, accounting or relevant degree; statutory audit work may require regulated professional qualifications."), ("accountant", "risk-analyst"), regulated="Statutory audit and signing authority are regulated; this entry-level profile does not confer eligibility."),
    _career("financial-analyst", "Financial Analyst", "Finance", "Financial analysis", ("finance analyst", "investment analyst"), "Organise financial information and prepare analysis to support planning, valuation or investment decisions.", ("financial-analysis", "excel", "financial-modeling", "statistics", "communication"), ("Finance, commerce, economics or quantitative degree; specific investment activities may be regulated."), ("risk-analyst", "accountant")),
    _career("risk-analyst", "Risk Analyst", "Finance", "Financial analysis", ("credit risk analyst", "operational risk analyst"), "Analyse defined financial or operational risks and help communicate evidence and control options.", ("statistics", "financial-analysis", "excel", "data-analysis", "communication"), ("Finance, economics, mathematics, statistics or related study; role scope varies."), ("financial-analyst", "actuarial-analyst")),
    _career("actuarial-analyst", "Actuarial Analyst", "Finance", "Financial analysis", ("actuarial student", "actuary trainee"), "Apply quantitative methods to questions involving uncertainty, risk and long-term financial outcomes.", ("statistics", "mathematics", "excel", "programming", "communication"), ("Strong mathematics/statistics background; professional actuarial qualification requires institute examinations."), ("risk-analyst", "data-scientist"), regulated="Professional actuarial titles and sign-off may have qualification requirements; verify with the relevant Indian institute."),
    _career("banking-operations-associate", "Banking Operations Associate", "Finance", "Financial services", ("bank operations associate", "banking associate"), "Support routine banking operations, documentation and customer or transaction workflows.", ("communication", "excel", "accounting", "data-privacy", "operations"), ("Commerce, business or other degree; employer-specific recruitment and regulatory checks apply."), ("accountant", "risk-analyst")),
    _career("civil-design-engineer", "Civil Design Engineer", "Engineering and infrastructure", "Built environment", ("civil engineer", "structural design engineer"), "Apply engineering methods to the planning or design of built-environment projects under appropriate professional review.", ("civil-engineering", "cad", "project-management", "communication"), ("Civil engineering degree; supervised practice and local approvals depend on scope and jurisdiction."), ("project-coordinator", "sustainability-analyst"), regulated="Professional sign-off and site responsibilities may require qualifications or registration."),
    _career("mechanical-design-engineer", "Mechanical Design Engineer", "Engineering and manufacturing", "Product and manufacturing engineering", ("mechanical engineer", "cad design engineer"), "Develop and evaluate mechanical components or systems against stated performance and manufacturing constraints.", ("mechanical-design", "cad", "statistics", "communication"), ("Mechanical engineering degree/diploma; design scope and sign-off expectations vary."), ("quality-engineer", "manufacturing-engineer")),
    _career("electrical-engineer", "Electrical Engineer", "Engineering and energy", "Electrical systems", ("electrical design engineer", "power systems engineer"), "Support the design, operation or analysis of electrical systems within defined safety and technical constraints.", ("electrical-circuits", "statistics", "project-management", "communication"), ("Electrical engineering degree/diploma; regulated safety and sign-off duties require appropriate qualification."), ("renewable-energy-analyst", "quality-engineer"), regulated="Electrical installation, safety sign-off and statutory practice can require authorization."),
    _career("electronics-embedded-engineer", "Electronics and Embedded Systems Engineer", "Engineering and manufacturing", "Electronics and hardware", ("embedded engineer", "electronics engineer", "firmware engineer"), "Develop or test electronic systems and embedded software for devices and equipment.", ("electronics", "c", "python", "testing", "git"), ("Electronics, electrical, instrumentation or computer engineering study."), ("software-developer", "quality-engineer")),
    _career("manufacturing-engineer", "Manufacturing Engineer", "Engineering and manufacturing", "Product and manufacturing engineering", ("production engineer", "process engineer"), "Improve or support production processes, equipment use and quality under site-specific safety and operating rules.", ("operations", "statistics", "project-management", "communication", "cad"), ("Mechanical, manufacturing, industrial or related engineering study."), ("quality-engineer", "supply-chain-analyst")),
    _career("quality-engineer", "Quality Engineer", "Engineering and manufacturing", "Product and manufacturing engineering", ("quality assurance engineer manufacturing", "qa engineer manufacturing"), "Use defined inspection, testing and process evidence to identify and address quality issues.", ("statistics", "testing", "communication", "operations", "data-analysis"), ("Engineering or science study relevant to the product/sector."), ("manufacturing-engineer", "data-analyst")),
    _career("renewable-energy-analyst", "Renewable Energy Analyst", "Energy and environment", "Energy systems", ("solar analyst", "energy analyst"), "Support the assessment, planning or monitoring of renewable-energy projects using technical and operational information.", ("sustainability", "data-analysis", "excel", "project-management", "electrical-circuits"), ("Engineering, environmental science, economics or energy-related study."), ("electrical-engineer", "sustainability-analyst")),
    _career("clinical-research-assistant", "Clinical Research Assistant", "Healthcare and life sciences", "Clinical and health research", ("clinical trial assistant", "clinical research coordinator assistant"), "Support defined research-study administration and documentation under a study team’s protocols and oversight.", ("clinical-research", "research-methods", "communication", "data-privacy"), ("Life science, pharmacy, nursing or health-related study; study-specific requirements vary."), ("public-health-associate", "biotech-research-associate"), regulated="Clinical care and trial responsibilities must follow applicable ethics, training and regulatory requirements."),
    _career("biotech-research-associate", "Biotechnology Research Associate", "Healthcare and life sciences", "Laboratory and life science", ("life sciences research associate", "biotech associate"), "Assist with laboratory or data tasks in a life-science research setting using documented methods and supervision.", ("lab-techniques", "research-methods", "statistics", "data-analysis"), ("Biotechnology, life sciences, chemistry or related degree; role methods vary."), ("clinical-research-assistant", "data-analyst")),
    _career("medical-laboratory-technologist", "Medical Laboratory Technologist", "Healthcare and life sciences", "Laboratory and life science", ("medical lab technologist", "medical laboratory technician"), "Perform defined laboratory procedures and maintain specimen and result workflows under applicable clinical standards.", ("lab-techniques", "data-privacy", "communication"), ("Recognized medical laboratory technology qualification; verify current Indian state and institutional requirements."), ("clinical-research-assistant",), regulated="Clinical laboratory practice can be subject to qualification, registration and state-specific requirements."),
    _career("public-health-associate", "Public Health Programme Associate", "Healthcare and life sciences", "Public health", ("public health analyst", "health programme associate"), "Support public-health programme operations, evidence gathering or monitoring within a defined population and service context.", ("public-health", "research-methods", "data-analysis", "communication", "statistics"), ("Public health, health science, social science or related study; field requirements vary."), ("data-analyst", "clinical-research-assistant")),
    _career("research-assistant", "Research Assistant", "Education and research", "Research", ("research associate", "project research assistant"), "Support a research project through evidence gathering, data or laboratory work, documentation and communication with the research team.", ("research-methods", "communication", "statistics", "data-analysis"), ("Relevant undergraduate study; methods and domain knowledge depend on the project."), ("data-analyst", "biotech-research-associate")),
    _career("research-analyst", "Research Analyst", "Education and research", "Research", ("research analyst", "research associate analyst"), "Gather and synthesize evidence to answer a defined research question, documenting methods and limitations.", ("research-methods", "data-analysis", "statistics", "writing", "communication"), ("Social science, economics, business, public policy or other domain study relevant to the research area."), ("research-assistant", "policy-research-associate")),
    _career("school-teacher", "School Teacher", "Education", "Teaching and learning", ("teacher", "school educator", "subject teacher"), "Plan and facilitate learning in a school subject or stage, assess progress and support learners.", ("teaching", "communication", "curriculum-design", "research-methods"), ("Subject degree plus teacher education or other recognized route, depending on school level and applicable rules."), ("instructional-designer",), regulated="Teacher eligibility can require recognized qualifications and current tests/approvals; verify the relevant authority."),
    _career("instructional-designer", "Instructional Designer", "Education", "Teaching and learning", ("learning experience designer", "curriculum designer"), "Structure learning content and activities around defined learner needs and learning outcomes.", ("curriculum-design", "communication", "ux-design", "research-methods"), ("Education, instructional design, psychology, communication or domain expertise; portfolios help show practice."), ("school-teacher", "product-designer")),
    _career("policy-research-associate", "Policy Research Associate", "Public service and social impact", "Public policy and research", ("policy analyst", "public policy researcher"), "Gather and analyse evidence about a defined policy question and communicate findings with limitations.", ("research-methods", "data-analysis", "statistics", "writing", "public-health"), ("Economics, public policy, law, social sciences or relevant domain study."), ("research-assistant", "data-analyst")),
    _career("legal-associate", "Legal Associate", "Law and compliance", "Legal services", ("junior lawyer", "legal analyst", "law associate"), "Support legal research, drafting and matter workflows within the scope of the practitioner’s qualifications and supervision.", ("law-basics", "research-methods", "writing", "communication"), ("Recognized law degree; practice as an advocate requires applicable Bar Council enrolment and rules."), ("compliance-analyst", "policy-research-associate"), regulated="Legal practice and reserved legal services are governed by Indian law and professional rules."),
    _career("compliance-analyst", "Compliance Analyst", "Finance and governance", "Compliance and control", ("regulatory compliance associate", "compliance associate"), "Help review policies, records and workflows against a defined organization or regulatory compliance scope.", ("compliance", "research-methods", "data-privacy", "communication", "excel"), ("Law, finance, business or relevant domain study; sector requirements vary."), ("legal-associate", "risk-analyst")),
    _career("visual-designer", "Visual Designer", "Media and design", "Creative practice", ("graphic designer", "graphic artist", "brand designer"), "Create visual communication for a defined audience, medium and brief.", ("visual-design", "communication", "writing", "ux-design"), ("Design degree/diploma or portfolio-led route."), ("product-designer", "digital-marketer")),
    _career("content-writer", "Content Writer", "Media and design", "Communication and media", ("technical writer", "copywriter", "content associate"), "Research, structure and edit written material for a specified audience and purpose.", ("writing", "research-methods", "communication", "digital-marketing"), ("Any relevant academic route; writing samples and subject accuracy are useful evidence."), ("digital-marketer", "market-research-analyst")),
    _career("digital-marketer", "Digital Marketing Associate", "Media and design", "Communication and media", ("digital marketing executive", "marketing associate"), "Plan, execute or evaluate digital communication activities for an organization or campaign.", ("digital-marketing", "data-analysis", "writing", "visual-design", "communication"), ("Marketing, communication or business study; demonstrated campaign work may help."), ("market-research-analyst", "content-writer")),
    _career("market-research-analyst", "Market Research Analyst", "Business and operations", "Analysis and planning", ("marketing research analyst", "consumer insights analyst"), "Study market conditions and consumer information to help organizations understand a defined question.", ("research-methods", "statistics", "data-analysis", "writing", "data-visualization"), ("Business, economics, statistics, social science or marketing study."), ("data-analyst", "digital-marketer"), source_ids=("ncs_nco_2015", "ncs_career_info", "nqr", "nsdc_sectors")),
    _career("human-resources-associate", "Human Resources Associate", "Business and operations", "People operations", ("hr associate", "hr executive", "people operations associate"), "Support defined recruitment, employee-service or people-operation workflows while handling personal information appropriately.", ("human-resources", "communication", "data-privacy", "operations", "excel"), ("Business, psychology, human resources or other degree; employer needs vary."), ("recruitment-associate", "operations-analyst")),
    _career("recruitment-associate", "Recruitment Associate", "Business and operations", "People operations", ("recruiter", "talent acquisition associate", "recruitment executive"), "Coordinate sourcing and selection workflows between candidates and employers under an agreed role specification.", ("human-resources", "communication", "research-methods", "data-privacy"), ("Multiple education routes; NQR has qualification records for recruitment roles."), ("human-resources-associate", "business-analyst")),
    _career("supply-chain-analyst", "Supply Chain Analyst", "Business and operations", "Operations and supply chain", ("logistics analyst", "inventory analyst"), "Use operational and inventory information to help describe or improve a defined supply-chain process.", ("supply-chain", "data-analysis", "excel", "statistics", "operations"), ("Supply chain, engineering, analytics or business study."), ("operations-analyst", "procurement-associate")),
    _career("procurement-associate", "Procurement Associate", "Business and operations", "Operations and supply chain", ("purchasing associate", "procurement analyst"), "Support a documented purchasing process, supplier communication and evaluation of stated requirements.", ("procurement", "communication", "excel", "operations", "compliance"), ("Business, supply chain, engineering or domain study; public procurement has separate rules."), ("supply-chain-analyst", "operations-analyst")),
    _career("operations-analyst", "Operations Analyst", "Business and operations", "Operations and supply chain", ("business operations analyst", "process improvement analyst"), "Study a defined operational process and use evidence to identify options for improving its performance.", ("operations", "data-analysis", "statistics", "excel", "business-analysis"), ("Business, engineering, economics or analytics study."), ("business-analyst", "supply-chain-analyst")),
    _career("project-coordinator", "Project Coordinator", "Business and operations", "Project delivery", ("project associate", "programme coordinator"), "Coordinate schedules, information and follow-up for a project under an accountable project lead.", ("project-management", "communication", "operations", "excel"), ("Multiple education routes; domain context and evidence of coordination are useful."), ("product-manager", "operations-analyst")),
    _career("agriculture-extension-associate", "Agriculture Extension Associate", "Agriculture and food systems", "Agriculture and field services", ("agri field associate", "agricultural extension worker"), "Support the communication of agricultural practices and services in a defined community or field context.", ("agriculture", "communication", "research-methods", "sustainability"), ("Agriculture, horticulture, veterinary or relevant diploma/degree; role requirements vary."), ("food-technologist", "sustainability-analyst")),
    _career("food-technologist", "Food Technologist", "Agriculture and food systems", "Food science and processing", ("food science associate", "food quality technologist"), "Support food product, process or quality work under applicable food-safety and organizational procedures.", ("food-science", "lab-techniques", "statistics", "communication"), ("Food technology, food science, chemistry or related qualification."), ("quality-engineer", "agriculture-extension-associate"), regulated="Food-safety responsibilities must follow applicable FSSAI and employer requirements."),
    _career("sustainability-analyst", "Sustainability Analyst", "Energy and environment", "Environment and sustainability", ("esg analyst", "environmental analyst"), "Organise and interpret environmental or sustainability information for a stated scope, methodology and reporting boundary.", ("sustainability", "environmental-science", "data-analysis", "research-methods", "writing"), ("Environmental science, engineering, economics or other domain study."), ("renewable-energy-analyst", "policy-research-associate")),
    _career("gis-assistant", "GIS Assistant", "Energy and environment", "Environment and geospatial", ("gis analyst", "geospatial analyst"), "Prepare and inspect spatial data and maps for a defined planning, research or operational question.", ("gis", "data-analysis", "statistics", "communication"), ("Geography, planning, environmental science, surveying or computing study."), ("urban-planning-assistant", "sustainability-analyst")),
    _career("urban-planning-assistant", "Urban Planning Assistant", "Engineering and infrastructure", "Built environment", ("planning assistant", "urban planner trainee"), "Support research, mapping and documentation for urban or regional planning work under professional oversight.", ("gis", "research-methods", "civil-engineering", "communication"), ("Planning, geography, architecture, civil engineering or related study; professional responsibilities vary."), ("gis-assistant", "policy-research-associate")),
)

CAREER_BY_ID = {career["id"]: career for career in CAREERS}
CAREER_BY_ID.update({career["id"].removeprefix("in-"): career for career in CAREERS})


def normalize(value: str) -> str:
    return " ".join(value.casefold().replace("-", " ").replace("/", " ").split())


def role_options() -> list[dict]:
    return [{"id": c["id"], "name": c["name"], "category": c["sector"], "aliases": c["aliases"]} for c in CAREERS]


def resolve_career(query: str, country_code: str = "IN") -> dict | None:
    needle = normalize(query)
    for career in CAREERS:
        if career["country_code"] != country_code.upper():
            continue
        labels = [career["id"], career["name"], *career["aliases"]]
        if any(needle == normalize(label) for label in labels):
            return career
    return None


def search_careers(query: str, limit: int = 10, country_code: str = "IN") -> list[dict]:
    needle = normalize(query)
    if len(needle) < 2:
        return []
    return search_career_records(CAREERS, needle, limit, country_code)


def search_career_records(records: list[dict] | tuple[dict, ...], query: str, limit: int = 10, country_code: str = "IN") -> list[dict]:
    needle = normalize(query)
    if len(needle) < 2:
        return []
    results = []
    for career in records:
        if career["country_code"] != country_code.upper():
            continue
        labels = [career["name"], career["id"], *career["aliases"], career["sector"], career["family"]]
        score = max((1.0 if needle == normalize(label) else SequenceMatcher(None, needle, normalize(label)).ratio() for label in labels), default=0)
        if any(normalize(label).startswith(needle) for label in labels):
            score = max(score, .86)
        if needle in normalize(career["summary"]):
            score = max(score, .65)
        if score >= .48:
            results.append((score, career))
    results.sort(key=lambda item: (-item[0], item[1]["name"].casefold()))
    return [career for _, career in results[:limit]]
