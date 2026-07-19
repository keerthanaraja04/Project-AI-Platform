# This file is run at Docker build time to regenerate embeddings.
# It wraps the train logic from app/domain_model/train.py.
import sys
sys.path.insert(0, "/app")

from app.domain_model.train import *  # noqa — runs training as a module side-effect
