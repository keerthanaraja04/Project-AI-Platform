from sentence_transformers import SentenceTransformer
import pickle
import hashlib
import json
import os
# 1. Define absolute paths relative to this file
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
OUTPUT_FILE = os.path.join(BASE_DIR, "domain_embeddings.pkl")
HASH_FILE   = os.path.join(BASE_DIR, "domain_embeddings.hash")
MODEL_NAME = "all-MiniLM-L6-v2"
training_data = {
    "Food Platform": [
        "online food delivery platform for restaurants",
        "restaurant management and food ordering system",
        "mobile app for food ordering and delivery",
        "cloud based food ordering platform with payments",
        "kitchen order management system",
        "food aggregator app like Swiggy or Zomato",
        "meal subscription and recipe delivery service",
        "catering management platform for events",
        "restaurant POS and menu management software",
        "ghost kitchen and cloud restaurant management app",
        "multi-restaurant order aggregation and dispatch",
        "tiffin delivery and meal prep subscription service",
    ],
    "E-commerce": [
        "online shopping website for selling products",
        "e-commerce platform with cart and checkout",
        "product catalog and order management system",
        "multi-vendor online marketplace",
        "inventory and payment based shopping platform",
        "B2C retail website with product listings",
        "fashion and clothing online store with filters",
        "electronics marketplace with seller management",
        "dropshipping platform with supplier integration",
        "wholesale and B2B procurement platform",
        "luxury goods marketplace with authentication",
        "subscription-box e-commerce with product curation",
    ],
    "FinTech": [
        "digital payment processing system",
        "online banking and transaction platform",
        "mobile wallet application",
        "financial services platform with compliance",
        "loan and credit management system",
        "stock trading and investment platform",
        "insurance policy management and claims system",
        "KYC and AML compliance verification platform",
        "cryptocurrency exchange and wallet app",
        "peer to peer lending and EMI platform",
        "wealth management and robo-advisor platform",
        "BNPL buy now pay later fintech application",
    ],
    "Healthcare": [
        "hospital management system",
        "online doctor appointment booking platform",
        "patient health records management system",
        "telemedicine application",
        "medical data management platform",
        "electronic health record EHR system",
        "pharmacy inventory and prescription management",
        "clinical trial and research data platform",
        "mental health and therapy appointment app",
        "medical imaging and diagnostic report system",
        "remote patient monitoring and wearable health",
        "AI-powered diagnostic and symptom checker app",
    ],
    "Education": [
        "online learning management system",
        "e-learning platform for students",
        "course management and assessment system",
        "virtual classroom platform",
        "education technology platform",
        "student progress tracking and grading system",
        "quiz and exam preparation application",
        "coding bootcamp and technical training platform",
        "school ERP with timetable and attendance",
        "certification and badge issuing learning platform",
        "peer tutoring and study group platform",
        "adaptive learning with AI personalization engine",
    ],
    "SaaS": [
        "subscription based software platform",
        "cloud software service with dashboard",
        "analytics and reporting SaaS platform",
        "business automation SaaS solution",
        "multi-tenant web application platform",
        "CRM system for sales and customer management",
        "project management and team collaboration tool",
        "enterprise resource planning ERP system",
        "business intelligence and data visualization tool",
        "helpdesk and ticket management SaaS",
        "no-code workflow automation SaaS builder",
        "document management and e-signature SaaS platform",
    ],
    "Logistics": [
        "fleet management and vehicle tracking system",
        "warehouse management and inventory tracking",
        "last mile delivery optimization platform",
        "freight and cargo booking system",
        "supply chain management platform",
        "route planning and dispatch management software",
        "cold chain and perishable goods logistics system",
        "courier and parcel tracking application",
        "port and customs clearance management system",
        "third party logistics 3PL provider platform",
        "cross-border shipping and customs documentation",
        "drone delivery route optimization system",
    ],
    "Real Estate": [
        "property listing and real estate portal",
        "rental property management platform",
        "home buying and mortgage advisory platform",
        "commercial real estate deal management system",
        "smart property search with map integration",
        "real estate CRM for brokers and agents",
        "construction project and contractor management",
        "tenant and landlord communication platform",
        "property valuation and appraisal system",
        "co-living and shared space booking platform",
        "fractional ownership and real estate investment platform",
        "VR property tour and 3D floor plan viewer",
    ],
    "Social Media": [
        "social networking platform with posts and feed",
        "community forum and discussion platform",
        "influencer and brand collaboration marketplace",
        "video sharing and short content platform",
        "professional networking app like LinkedIn",
        "interest-based community and group platform",
        "content creator monetization and subscription app",
        "event discovery and social calendar app",
        "location based social app with friend suggestions",
        "dating and matchmaking platform",
        "live streaming social commerce platform",
        "niche hobby community and social platform",
    ],
    "Gaming": [
        "multiplayer online game platform",
        "mobile gaming app with leaderboards and rewards",
        "game tournament and esports management platform",
        "RPG game with quests levels and character system",
        "social casino and card game platform",
        "game streaming and broadcasting platform",
        "virtual reality gaming experience app",
        "play to earn blockchain game platform",
        "game analytics and player retention dashboard",
        "educational gamification learning platform",
        "fantasy sports and prediction gaming platform",
        "game modding and user generated content platform",
    ],
    "Cybersecurity": [
        "network intrusion detection and prevention system",
        "vulnerability assessment and penetration testing tool",
        "security information and event management SIEM",
        "threat intelligence and cyber risk platform",
        "endpoint detection and response EDR system",
        "zero trust network access security platform",
        "identity and access management IAM system",
        "security audit and compliance management tool",
        "data loss prevention and encryption platform",
        "dark web monitoring and breach detection service",
        "phishing simulation and security awareness training",
        "devsecops pipeline and code security scanner",
    ],
    "Travel & Hospitality": [
        "flight and hotel booking platform",
        "travel itinerary planning and management app",
        "tour package and holiday booking system",
        "hotel property management system PMS",
        "visa and travel document management platform",
        "travel agency CRM and booking management",
        "cruise line reservation and management system",
        "car rental and transportation booking platform",
        "travel loyalty and rewards points system",
        "event and conference venue booking platform",
        "airport concierge and lounge management system",
        "sustainable travel and eco-tourism booking platform",
    ],
    "IoT & Smart Systems": [
        "IoT device monitoring and management platform",
        "smart home automation and control system",
        "industrial IoT and factory monitoring solution",
        "connected vehicle and telematics platform",
        "smart city infrastructure management system",
        "agriculture IoT and crop monitoring app",
        "wearable device data collection platform",
        "energy management and smart meter system",
        "remote asset tracking with GPS and sensors",
        "predictive maintenance for industrial equipment",
        "smart building HVAC and occupancy management",
        "fleet electrification and EV charging management",
    ],
    "HR & Workforce": [
        "employee management and HR software system",
        "payroll processing and salary management platform",
        "recruitment applicant tracking system ATS",
        "employee performance review and appraisal tool",
        "leave attendance and timesheet management system",
        "onboarding and offboarding workflow platform",
        "workforce scheduling and shift management app",
        "employee benefits and expense management tool",
        "learning and development training portal for HR",
        "company culture and engagement survey platform",
        "diversity hiring and bias reduction recruitment tool",
        "gig workforce and contractual staff management platform",
    ],
    # ── NEW DOMAINS ──────────────────────────────────────────────────────────────
    "AI & Machine Learning": [
        "machine learning model training and deployment platform",
        "AI-powered recommendation engine for e-commerce",
        "natural language processing NLP chatbot platform",
        "computer vision quality inspection system",
        "predictive analytics and forecasting platform",
        "MLOps pipeline for model lifecycle management",
        "generative AI content creation tool",
        "large language model fine-tuning and serving API",
        "AI document classification and extraction platform",
        "fraud detection using machine learning models",
        "real-time anomaly detection with deep learning",
        "AI-driven personalisation and segmentation engine",
    ],
    "CRM & Sales": [
        "customer relationship management CRM platform",
        "B2B sales pipeline and deal tracking system",
        "lead generation and contact management tool",
        "sales forecasting and quota management platform",
        "email marketing and outreach automation CRM",
        "sales performance analytics and reporting dashboard",
        "opportunity management and proposal generation tool",
        "account-based marketing ABM platform",
        "field sales and territory management application",
        "customer success and retention management platform",
        "voice of customer feedback and NPS tracking system",
        "configure price quote CPQ software for sales teams",
    ],
    "Media & OTT": [
        "video on demand OTT streaming platform",
        "live streaming broadcasting and monetization platform",
        "podcast hosting and distribution platform",
        "digital newspaper and news aggregation portal",
        "subscription-based content creator platform",
        "music streaming and playlist management service",
        "video encoding transcoding and CDN delivery system",
        "DRM and content protection for media streaming",
        "sports live streaming and fan engagement platform",
        "ad-supported free streaming AVOD platform",
        "multi-language subtitle and accessibility media platform",
        "behind-the-scenes content and studio management system",
    ],
    "LegalTech": [
        "law firm case and matter management software",
        "AI-powered contract review and drafting tool",
        "legal document management and e-discovery platform",
        "court hearing scheduling and docket management system",
        "client onboarding and KYC for law firms",
        "e-signature and digital notarisation platform",
        "IP trademark and patent portfolio management",
        "compliance and regulatory reporting legal tool",
        "legal billing and time-tracking software",
        "arbitration and dispute resolution management platform",
        "contract lifecycle management CLM system",
        "GDPR and data privacy compliance management tool",
    ],
    "AgriTech": [
        "precision farming and crop monitoring platform",
        "AI crop disease detection from drone imagery",
        "farm management and field operations software",
        "agri-marketplace connecting farmers to buyers",
        "soil health and irrigation advisory system",
        "livestock and cattle management platform",
        "weather-based crop advisory and insurance system",
        "cold storage and post-harvest management platform",
        "input procurement and agri-supply chain tool",
        "FPO and cooperative management platform for farmers",
        "farm loan and microfinance platform for agriculture",
        "traceability and organic certification tracking system",
    ],
    "Manufacturing & ERP": [
        "manufacturing execution system MES for factory floor",
        "enterprise resource planning ERP for manufacturing",
        "bill of materials BOM and production planning system",
        "quality control and ISO compliance management tool",
        "machine downtime and OEE monitoring dashboard",
        "raw material procurement and supplier management",
        "finished goods inventory and dispatch management",
        "work order and job card management system",
        "shop floor scheduling and capacity planning tool",
        "lean manufacturing and kaizen improvement tracker",
        "industry 4.0 digital twin and automation system",
        "multi-plant production and cost centre management",
    ],
    "Blockchain & Web3": [
        "NFT marketplace for digital art and collectibles",
        "DeFi lending and yield farming protocol",
        "DAO governance and community voting platform",
        "blockchain-based supply chain traceability system",
        "smart contract development and audit platform",
        "cryptocurrency wallet and portfolio manager",
        "play-to-earn web3 gaming platform",
        "tokenised real estate investment platform",
        "cross-chain bridge and asset swap protocol",
        "soulbound token and digital identity platform",
        "blockchain ticketing and event management",
        "decentralised exchange DEX with liquidity pools",
    ],
    "Supply Chain": [
        "end-to-end supply chain visibility and tracking platform",
        "supplier onboarding and vendor management portal",
        "purchase order and procurement automation system",
        "demand forecasting and inventory replenishment tool",
        "multi-warehouse and distribution centre management",
        "RFQ request for quotation and bidding platform",
        "supply chain risk monitoring and disruption alerts",
        "returns and reverse logistics management system",
        "B2B order management and fulfilment platform",
        "supply chain analytics and spend analysis dashboard",
        "global trade and import-export compliance platform",
        "sustainable sourcing and ESG supply chain tracker",
    ],
}


def _compute_hash() -> str:
    """MD5 hash of the entire training_data dict — changes if any sample is edited."""
    raw = json.dumps(training_data, sort_keys=True).encode()
    return hashlib.md5(raw).hexdigest()


def _load_saved_hash() -> str:
    if os.path.exists(HASH_FILE):
        with open(HASH_FILE) as f:
            return f.read().strip()
    return ""


def _save_hash(h: str):
    with open(HASH_FILE, "w") as f:
        f.write(h)


def train_and_save():
    current_hash = _compute_hash()
    saved_hash   = _load_saved_hash()

    if current_hash == saved_hash and os.path.exists(OUTPUT_FILE):
        print(f"✅ Embeddings up-to-date (hash: {current_hash[:8]}…). Skipping retraining.")
        return

    print(f"🔁 Training data changed — regenerating embeddings for {len(training_data)} domains…")
    model = SentenceTransformer(MODEL_NAME)

    embeddings = {}
    for domain, texts in training_data.items():
        vectors = model.encode(texts, normalize_embeddings=True, show_progress_bar=False)
        embeddings[domain] = vectors
        print(f"  ✅ {domain} ({len(texts)} samples)")

    with open(OUTPUT_FILE, "wb") as f:
        pickle.dump(embeddings, f)

    _save_hash(current_hash)
    print(f"\n✅ Saved to {OUTPUT_FILE}  (hash: {current_hash[:8]}…)")


if __name__ == "__main__":
    train_and_save()
