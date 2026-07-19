import os
import pickle
import numpy as np
from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity
from app.domain_model.domain_keywords import DOMAIN_KEYWORDS

# Import training function
from app.domain_model.train import train_and_save

# Absolute path logic
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
EMBEDDINGS_FILE = os.path.join(BASE_DIR, "domain_embeddings.pkl")

# Check if the file exists; if not, generate it
if not os.path.exists(EMBEDDINGS_FILE):
    print("Warning: domain_embeddings.pkl not found! Generating it now...")
    train_and_save()

model = SentenceTransformer("all-MiniLM-L6-v2")

# Load embeddings
with open(EMBEDDINGS_FILE, "rb") as f:
    DOMAIN_EMBEDDINGS = pickle.load(f)


# ─── Multi-word phrase keywords for stronger matching ─────────────────────────
PHRASE_KEYWORDS = {
    "Food Platform": ["food delivery", "restaurant management", "food ordering", "meal kit", "cloud kitchen"],
    "E-commerce": ["online shopping", "product catalog", "shopping cart", "multi vendor", "order management"],
    "FinTech": ["digital payment", "online banking", "mobile wallet", "loan management", "stock trading", "kyc verification"],
    "Healthcare": ["patient management", "appointment booking", "health record", "telemedicine", "medical diagnosis"],
    "Education": ["learning management", "online course", "student enrollment", "quiz system", "virtual classroom"],
    "SaaS": ["subscription based", "multi tenant", "cloud software", "business automation", "analytics platform"],
    "Logistics": ["fleet management", "shipment tracking", "route optimization", "warehouse management", "supply chain"],
    "Real Estate": ["property listing", "real estate", "home buying", "rental management", "property search"],
    "Social Media": ["social network", "content sharing", "user feed", "social platform", "community forum"],
    "Gaming": ["multiplayer game", "game platform", "leaderboard system", "in-app purchase", "game tournament"],
    "Cybersecurity": ["threat detection", "vulnerability scanning", "security audit", "intrusion detection", "penetration testing"],
    "Travel & Hospitality": ["flight booking", "hotel booking", "travel planning", "tour package", "itinerary management"],
    "IoT & Smart Systems": ["smart home", "device monitoring", "sensor data", "industrial iot", "predictive maintenance"],
    "HR & Workforce": ["employee management", "payroll processing", "recruitment system", "leave management", "performance review"],
}


def _softmax(scores_dict: dict) -> dict:
    """Apply softmax normalization for calibrated confidence scores."""
    vals = np.array(list(scores_dict.values()))
    # Temperature scaling for sharper differentiation
    temperature = 0.15
    exp_vals = np.exp((vals - vals.max()) / temperature)
    softmax_vals = exp_vals / exp_vals.sum()
    return {k: float(v) for k, v in zip(scores_dict.keys(), softmax_vals)}


def _phrase_match_score(text: str, domain: str) -> float:
    """Score based on multi-word phrase matches (stronger signal than single words)."""
    phrases = PHRASE_KEYWORDS.get(domain, [])
    hits = sum(1 for phrase in phrases if phrase in text)
    # Phrase matches are worth more (0.12 each, capped at 0.40)
    return min(hits * 0.12, 0.40)


def _feature_boost_score(features: list, domain: str) -> float:
    """Boost score if user-specified features match domain concepts."""
    if not features:
        return 0.0
    keywords = DOMAIN_KEYWORDS.get(domain, [])
    phrases = PHRASE_KEYWORDS.get(domain, [])
    all_terms = keywords + phrases

    boost = 0.0
    for feat in features:
        feat_lower = feat.lower()
        for term in all_terms:
            if term in feat_lower or feat_lower in term:
                boost += 0.06
                break
    return min(boost, 0.25)


def predict_domain(user_input: str, features: list = None):
    """
    Enhanced domain prediction with:
    - Semantic similarity (sentence embeddings)
    - Single-word keyword boosting
    - Multi-word phrase matching (stronger signal)
    - Feature list boosting
    - Softmax confidence calibration
    """
    text = user_input.lower()
    features = features or []

    input_vec = model.encode([user_input], normalize_embeddings=True)

    raw_scores = {}

    for domain, vectors in DOMAIN_EMBEDDINGS.items():
        # 1. Semantic similarity via cosine (primary signal)
        embed_score = float(cosine_similarity(input_vec, vectors).mean())

        # 2. Single-word keyword boosting (capped)
        keyword_hits = sum(1 for kw in DOMAIN_KEYWORDS.get(domain, []) if kw in text)
        keyword_score = min(keyword_hits * 0.07, 0.25)

        # 3. Multi-word phrase matching (stronger)
        phrase_score = _phrase_match_score(text, domain)

        # 4. Feature list boost
        feature_score = _feature_boost_score(features, domain)

        raw_scores[domain] = embed_score + keyword_score + phrase_score + feature_score

    # Sort all domains by raw score descending
    sorted_domains = sorted(raw_scores.items(), key=lambda x: x[1], reverse=True)
    best_domain, best_raw_score = sorted_domains[0]

    if best_raw_score < 0.25:
        return {
            "domain": "Unknown",
            "confidence": round(best_raw_score, 2),
            "message": "Insufficient project details — please describe your idea more clearly",
            "top_domains": []
        }

    # Apply softmax for calibrated confidence
    calibrated = _softmax(raw_scores)

    # Top-3 predictions with calibrated confidences
    top_3_domains = sorted_domains[:3]
    top_3 = [
        {
            "domain": d,
            "confidence": round(min(calibrated.get(d, 0), 1.0), 2),
            "raw_score": round(s, 3),
        }
        for d, s in top_3_domains
    ]

    return {
        "domain": best_domain,
        "confidence": round(min(calibrated.get(best_domain, best_raw_score), 1.0), 2),
        "candidates": top_3
    }
