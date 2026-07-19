# Negotiation tradeoff rules per domain
# Each domain has: core features, premium features, and negotiation levers

DOMAIN_TRADEOFFS = {
    "Food Platform": {
        "core_features": ["User Registration", "Menu Management", "Order System", "Basic Payment"],
        "standard_features": ["Real-Time Delivery Tracking", "Push Notifications", "Reviews & Ratings"],
        "premium_features": ["AI Recommendations", "Loyalty Programs", "Multi-Restaurant Support", "Analytics Dashboard"],
        "cost_per_week": 0.8,   # Lakhs
        "min_team_size": 3,
    },
    "E-commerce": {
        "core_features": ["Product Catalog", "Cart & Checkout", "Basic Payment", "Order Management"],
        "standard_features": ["Search & Filters", "Wishlists", "Email Notifications", "Admin Panel"],
        "premium_features": ["Multi-Vendor", "AI Recommendations", "Advanced Analytics", "Loyalty Points"],
        "cost_per_week": 0.9,
        "min_team_size": 3,
    },
    "FinTech": {
        "core_features": ["User KYC", "Wallet System", "Basic Transactions", "Security Audit"],
        "standard_features": ["Fund Transfer", "Statement & Reports", "2FA Authentication"],
        "premium_features": ["Fraud Detection AI", "Compliance Automation", "Trading Module", "Open Banking API"],
        "cost_per_week": 1.5,
        "min_team_size": 5,
    },
    "Healthcare": {
        "core_features": ["Patient Registration", "Appointment Booking", "Doctor Profiles", "Basic EHR"],
        "standard_features": ["Prescription Management", "Notifications", "Payment"],
        "premium_features": ["Telemedicine Video Calls", "AI Diagnosis Assist", "Lab Integration", "HIPAA Compliance"],
        "cost_per_week": 1.2,
        "min_team_size": 4,
    },
    "Education": {
        "core_features": ["Course Catalog", "Student Enrollment", "Lesson Access", "Basic Progress Tracking"],
        "standard_features": ["Quizzes & Assessments", "Certificates", "Discussion Forum"],
        "premium_features": ["Live Classes", "AI Tutor", "Gamification", "Multi-Language Support"],
        "cost_per_week": 0.7,
        "min_team_size": 3,
    },
    "SaaS": {
        "core_features": ["Auth & User Management", "Core Dashboard", "Basic CRUD Operations"],
        "standard_features": ["Role-Based Access", "Notifications", "API Access", "Reports"],
        "premium_features": ["Multi-Tenancy", "SSO/OAuth", "Advanced Analytics", "White-Labeling"],
        "cost_per_week": 1.0,
        "min_team_size": 3,
    },
    "Logistics": {
        "core_features": ["Shipment Tracking", "Order Management", "Basic Route Planning"],
        "standard_features": ["Driver App", "Warehouse Management", "Notifications"],
        "premium_features": ["AI Route Optimization", "Fleet Analytics", "3PL Integration", "Predictive ETA"],
        "cost_per_week": 1.0,
        "min_team_size": 4,
    },
    "Real Estate": {
        "core_features": ["Property Listings", "Search & Filter", "Broker Profiles"],
        "standard_features": ["Map Integration", "Inquiry Forms", "Image Gallery"],
        "premium_features": ["Virtual Tours", "Mortgage Calculator", "AI Valuation", "CRM Integration"],
        "cost_per_week": 0.8,
        "min_team_size": 3,
    },
    "Social Media": {
        "core_features": ["User Profiles", "Posts & Feed", "Follow System", "Basic Messaging"],
        "standard_features": ["Stories", "Comments & Likes", "Notifications", "Search"],
        "premium_features": ["AI Feed Algorithm", "Live Streaming", "Content Monetization", "Moderation AI"],
        "cost_per_week": 1.1,
        "min_team_size": 4,
    },
    "Gaming": {
        "core_features": ["User Accounts", "Core Game Mechanics", "Leaderboard", "Basic Levels"],
        "standard_features": ["Multiplayer (2–4 players)", "Achievements", "In-App Purchases"],
        "premium_features": ["Real-Time Multiplayer (100+)", "Tournaments", "Blockchain Rewards", "Voice Chat"],
        "cost_per_week": 1.3,
        "min_team_size": 4,
    },
    "Cybersecurity": {
        "core_features": ["Vulnerability Scanning", "Log Collection", "Basic Alerting"],
        "standard_features": ["SIEM Dashboard", "Incident Reports", "Role-Based Access"],
        "premium_features": ["Threat Intelligence Feed", "AI Anomaly Detection", "Zero Trust Network", "Automated Remediation"],
        "cost_per_week": 1.8,
        "min_team_size": 5,
    },
    "Travel & Hospitality": {
        "core_features": ["Search & Booking", "User Accounts", "Basic Payment"],
        "standard_features": ["Itinerary Management", "Notifications", "Reviews"],
        "premium_features": ["Dynamic Pricing", "GDS/OTA Integration", "Loyalty Points", "Multi-Currency"],
        "cost_per_week": 1.0,
        "min_team_size": 3,
    },
    "IoT & Smart Systems": {
        "core_features": ["Device Registration", "Basic Telemetry", "Dashboard Monitoring"],
        "standard_features": ["Alerting & Notifications", "Historical Data", "Remote Control"],
        "premium_features": ["Predictive Maintenance AI", "Edge Computing", "Digital Twin", "Multi-Protocol Support"],
        "cost_per_week": 1.4,
        "min_team_size": 4,
    },
    "HR & Workforce": {
        "core_features": ["Employee Management", "Attendance Tracking", "Leave Management"],
        "standard_features": ["Payroll Processing", "Performance Reviews", "Notifications"],
        "premium_features": ["ATS Recruitment Module", "AI Performance Insights", "Expense Management", "Learning Portal"],
        "cost_per_week": 0.9,
        "min_team_size": 3,
    },
}
