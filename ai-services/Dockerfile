FROM python:3.11-slim-bullseye

WORKDIR /app

# System dependencies for blueprint images
# Using --no-install-recommends to keep the image lean
RUN apt-get update && apt-get install -y --no-install-recommends graphviz && rm -rf /var/lib/apt/lists/*

# Install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir --default-timeout=1000 -r requirements.txt

# Copy AI service code
COPY app ./app
COPY train_embeddings.py .

# 🔁 Auto-retrain domain embeddings at build time (picks up all 14 domains)
RUN python train_embeddings.py

# Create output directory for images
RUN mkdir -p generated

# Expose AI service port
EXPOSE 9000

# Start AI service
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "9000"]
