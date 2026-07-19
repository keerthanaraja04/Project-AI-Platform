def generate_blueprint(domain: str, features: list):
    """
    Returns a domain-specific logical architecture blueprint.
    """

    feature_set = [f.lower() for f in features]

    # ── Common base (every domain) ─────────────────────────────────────────
    blueprint = {
        "frontend": ["Web UI (React)", "Authentication Pages", "Dashboard"],
        "backend":  ["API Gateway (FastAPI)", "Auth Service", "Notification Service"],
        "database": ["MySQL (Users, Config)"],
        "integrations": [],
        "infrastructure": ["Docker / Kubernetes", "CI/CD Pipeline", "Cloud Hosting (AWS/GCP)"]
    }

    # ── Domain-specific layers ─────────────────────────────────────────────
    if domain == "E-commerce":
        blueprint["frontend"] += ["Product Pages", "Cart & Checkout", "Order History"]
        blueprint["backend"]  += ["Product Service", "Order Service", "Inventory Service", "Search Service"]
        blueprint["database"] += ["Products Table", "Orders Table", "Inventory Table", "Reviews Table"]
        blueprint["integrations"] += ["Payment Gateway (Stripe/Razorpay)", "Email (SendGrid)", "SMS (Twilio)"]

    elif domain == "Food Platform":
        blueprint["frontend"] += ["Menu Browser", "Cart & Order Tracking", "Delivery Map"]
        blueprint["backend"]  += ["Menu Service", "Order Service", "Delivery Tracking Service"]
        blueprint["database"] += ["Restaurants Table", "Menu Items Table", "Orders Table"]
        blueprint["integrations"] += ["Payment Gateway", "Google Maps API", "SMS Notifications"]

    elif domain == "FinTech":
        blueprint["frontend"] += ["Wallet Dashboard", "Transaction History", "KYC Verification"]
        blueprint["backend"]  += ["Transaction Engine", "KYC Service", "Compliance Service", "Fraud Detection"]
        blueprint["database"] += ["Accounts Table", "Transactions Ledger", "KYC Records", "Audit Logs"]
        blueprint["integrations"] += ["Banking API (RBI)", "Payment Network", "SMS/Email OTP", "AML Provider"]

    elif domain == "Healthcare":
        blueprint["frontend"] += ["Patient Portal", "Appointment Booking", "Health Records"]
        blueprint["backend"]  += ["Patient Service", "Appointment Service", "EHR Service", "Prescription Service"]
        blueprint["database"] += ["Patients Table", "Appointments Table", "EHR Records", "Prescriptions Table"]
        blueprint["integrations"] += ["Telemedicine (WebRTC)", "Lab API", "Pharmacy Integration", "HL7/FHIR"]

    elif domain == "Education":
        blueprint["frontend"] += ["Course Catalog", "Video Player", "Quiz Module", "Progress Tracker"]
        blueprint["backend"]  += ["Course Service", "Assessment Engine", "Certificate Service", "Video Service"]
        blueprint["database"] += ["Courses Table", "Enrollments Table", "Quiz Results", "Certificates Table"]
        blueprint["integrations"] += ["Video CDN (Vimeo/Cloudflare)", "Payment Gateway", "Zoom SDK (Live Classes)"]

    elif domain == "SaaS":
        blueprint["frontend"] += ["Multi-Tenant Dashboard", "Settings Panel", "Analytics View", "Role Management"]
        blueprint["backend"]  += ["Tenant Service", "RBAC Service", "Analytics Engine", "Audit Service"]
        blueprint["database"] += ["Tenants Table", "Users Table", "Events Table", "Reports Table"]
        blueprint["integrations"] += ["SSO/OAuth (Google, MS)", "Stripe Billing", "Slack Webhooks", "Datadog Monitoring"]

    elif domain == "Logistics":
        blueprint["frontend"] += ["Shipper Dashboard", "Tracking Map", "Driver App", "Warehouse View"]
        blueprint["backend"]  += ["Shipment Service", "Route Engine", "Fleet Service", "Warehouse Service"]
        blueprint["database"] += ["Shipments Table", "Routes Table", "Drivers Table", "Warehouses Table"]
        blueprint["integrations"] += ["Google Maps / HERE Maps", "Courier APIs (FedEx/DHL)", "SMS Notifications", "IoT GPS Devices"]

    elif domain == "Real Estate":
        blueprint["frontend"] += ["Property Listings", "Map Search", "Broker Profiles", "Contact Forms"]
        blueprint["backend"]  += ["Listing Service", "Search & Filter Engine", "Lead Management", "Document Service"]
        blueprint["database"] += ["Properties Table", "Agents Table", "Leads Table", "Documents Table"]
        blueprint["integrations"] += ["Google Maps API", "Payment Gateway", "WhatsApp/SMS", "DocuSign E-Sign"]

    elif domain == "Social Media":
        blueprint["frontend"] += ["Feed", "Profile Pages", "Stories", "Messaging", "Explore"]
        blueprint["backend"]  += ["Post Service", "Feed Algorithm", "Messaging Service", "Media Service", "Moderation Service"]
        blueprint["database"] += ["Users Table", "Posts Table", "Follows Table", "Messages Table", "Media Store (S3)"]
        blueprint["integrations"] += ["CDN (CloudFront)", "Push Notifications (FCM)", "WebSockets (Messaging)", "AI Moderation API"]

    elif domain == "Gaming":
        blueprint["frontend"] += ["Game Client / UI", "Leaderboard", "Player Profile", "Store"]
        blueprint["backend"]  += ["Game Server", "Matchmaking Service", "Leaderboard Service", "Reward Engine"]
        blueprint["database"] += ["Players Table", "Game Sessions Table", "Scores Table", "Inventory Table"]
        blueprint["integrations"] += ["Real-Time Multiplayer (WebSocket)", "Payment (IAP)", "Analytics (Firebase)", "Anti-Cheat Service"]

    elif domain == "Cybersecurity":
        blueprint["frontend"] += ["SIEM Dashboard", "Alert Console", "Threat Map", "Reports"]
        blueprint["backend"]  += ["Log Ingestion Service", "Threat Analysis Engine", "Alert Service", "Compliance Service"]
        blueprint["database"] += ["Events Log (Elasticsearch)", "Incidents Table", "Rules Table", "Audit Table"]
        blueprint["integrations"] += ["Threat Intel Feeds (STIX/TAXII)", "SIEM Tools", "LDAP/AD Integration", "SOAR Platform"]

    elif domain == "Travel & Hospitality":
        blueprint["frontend"] += ["Search & Booking UI", "Itinerary Manager", "Reviews", "My Trips"]
        blueprint["backend"]  += ["Search Service", "Booking Engine", "Pricing Service", "Review Service"]
        blueprint["database"] += ["Bookings Table", "Inventory Table", "Pricing Table", "Reviews Table"]
        blueprint["integrations"] += ["GDS/OTA API (Amadeus)", "Payment Gateway", "Maps API", "Email (Booking Confirmations)"]

    elif domain == "IoT & Smart Systems":
        blueprint["frontend"] += ["Device Dashboard", "Telemetry Graphs", "Alert Panel", "Device Config"]
        blueprint["backend"]  += ["Device Registry", "Telemetry Ingestion", "Alert Engine", "Command Service"]
        blueprint["database"] += ["Devices Table", "Telemetry TimeSeries (InfluxDB)", "Alerts Table"]
        blueprint["integrations"] += ["MQTT Broker (Mosquitto)", "AWS IoT / Azure IoT", "Firmware OTA Server", "Twilio Alerts"]

    elif domain == "HR & Workforce":
        blueprint["frontend"] += ["Employee Portal", "Leave Management", "Payroll View", "Performance Board"]
        blueprint["backend"]  += ["Employee Service", "Payroll Engine", "Attendance Service", "Appraisal Service"]
        blueprint["database"] += ["Employees Table", "Attendance Table", "Payroll Table", "Reviews Table"]
        blueprint["integrations"] += ["Biometric Integration", "Bank Payroll API", "Email/SMS", "Tax Compliance API"]

    else:
        # Fallback generic
        blueprint["backend"]  += ["Core Business Service", "Reporting Service"]
        blueprint["database"] += ["Core Data Table", "Reports Table"]

    # ── Feature-level additions (cross-domain) ─────────────────────────────
    if "payment" in feature_set:
        if "Payment Gateway (Stripe/Razorpay)" not in blueprint["integrations"]:
            blueprint["integrations"].append("Payment Gateway (Stripe / Razorpay)")

    if "real-time tracking" in feature_set:
        blueprint["integrations"].append("WebSockets / Firebase Realtime DB")

    if "analytics" in feature_set:
        blueprint["backend"].append("Analytics Engine")
        blueprint["integrations"].append("Data Warehouse (BigQuery / Redshift)")

    if "notifications" in feature_set or "notification" in feature_set:
        blueprint["integrations"].append("Push Notifications (FCM / APNs)")

    if "ai" in feature_set or "ml" in feature_set:
        blueprint["backend"].append("AI/ML Inference Service")
        blueprint["integrations"].append("ML Platform (OpenAI / HuggingFace)")

    if "geolocation" in feature_set:
        if "Google Maps API" not in blueprint["integrations"] and "Google Maps / HERE Maps" not in blueprint["integrations"]:
            blueprint["integrations"].append("Google Maps API")

    if "streaming" in feature_set or "video" in feature_set:
        blueprint["integrations"].append("Video CDN (CloudFront / Cloudflare Stream)")

    if "blockchain" in feature_set:
        blueprint["backend"].append("Blockchain Service (Smart Contracts)")
        blueprint["integrations"].append("Ethereum / Solana / Polygon Network")

    return blueprint
