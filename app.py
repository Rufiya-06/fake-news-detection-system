from flask import Flask, request, jsonify
from flask_cors import CORS
import joblib
import os
import warnings

# Reduce TensorFlow and absl verbosity
os.environ.setdefault('TF_CPP_MIN_LOG_LEVEL', '2')  # INFO and WARNING suppressed
try:
    # absl logs can still be verbose
    from absl import logging as absl_logging
    absl_logging.set_verbosity(absl_logging.ERROR)
except Exception:
    pass

# Silence sklearn version mismatch unpickle warning at runtime
warnings.filterwarnings(
    "ignore",
    message="Trying to unpickle estimator",
)

import re, string
import random
import pandas as pd

# Models will be loaded lazily to avoid heavy imports at startup
log_reg = None
vectorizer = None
tokenizer = None
lstm_model = None

max_len = 200  # same as used during training

def load_models():
    """Load models on first request to /predict. This avoids importing heavy ML libs at startup."""
    global log_reg, vectorizer, tokenizer, lstm_model
    if lstm_model is not None and log_reg is not None:
        return
    # import heavy ML libs here
    from tensorflow.keras.models import load_model as keras_load_model
    from tensorflow.keras.preprocessing.sequence import pad_sequences as keras_pad_sequences
    # assign pad_sequences to a module-level name for predict usage
    globals()['pad_sequences'] = keras_pad_sequences

    log_reg = joblib.load("logistic_model.pkl")
    vectorizer = joblib.load("tfidf_vectorizer.pkl")
    tokenizer = joblib.load("tokenizer.pkl")
    lstm_model = keras_load_model("lstm_model.h5")

# Preprocessing function
def clean_text(text):
    text = text.lower()
    # remove URLs
    text = re.sub(r"http\S+", "", text)
    text = text.translate(str.maketrans("", "", string.punctuation))
    # remove digits
    text = re.sub(r"\d+", "", text)
    return text

app = Flask(__name__)
CORS(app)

@app.route('/predict', methods=['POST'])
def predict():
    data = request.get_json()
    text = data.get('text', '')

    if not text:
        return jsonify({"error": "No text provided"}), 400

    clean = clean_text(text)
    # Ensure models are loaded (lazy load)
    try:
        load_models()
    except Exception as e:
        return jsonify({"error": f"Model load failed: {e}"}), 500

    # LSTM prediction only
    try:
        seq = tokenizer.texts_to_sequences([clean])
        pad = pad_sequences(seq, maxlen=max_len, padding="post")
        proba = float(lstm_model.predict(pad)[0][0])
        lstm_pred = 1 if proba > 0.5 else 0
    except Exception as e:
        return jsonify({"error": f"Prediction failed: {e}"}), 500

    if lstm_pred == 1:
        result = "✅ True News"
    else:
        result = "🚫 Fake News"

    # If debug flag provided in JSON, return probability and cleaned text for inspection
    debug = data.get('debug', False)
    if debug:
        return jsonify({
            "result": result,
            "probability": proba,
            "cleaned_text": clean
        })

    return jsonify({
        "result": result
    })


@app.route('/examples', methods=['GET'])
def examples():
    """Return random examples read from an Excel file.

    Query params:
      - path: optional, path to Excel file (default from user request)
      - n: number of examples to return (default 1)
    """
    # default to project-local file if no path provided
    default_path = os.path.join(app.root_path, 'randomexamples.xlsx')
    path = request.args.get('path', default_path)
    try:
        n = int(request.args.get('n', '1'))
    except ValueError:
        n = 1

    try:
        # Try reading directly first
        try:
            df = pd.read_excel(path, engine='openpyxl')
        except PermissionError:
            # OneDrive sometimes blocks direct reads; try a copy to temp
            import tempfile, shutil
            tmp = tempfile.NamedTemporaryFile(delete=False, suffix='.xlsx')
            shutil.copy(path, tmp.name)
            df = pd.read_excel(tmp.name, engine='openpyxl')
        except Exception:
            # re-raise to outer handler
            raise
        # try common column names
        if 'text' in df.columns.str.lower():
            col = df.columns[df.columns.str.lower() == 'text'][0]
        else:
            # fallback to first column
            col = df.columns[0]
        texts = df[col].dropna().astype(str).tolist()
        if not texts:
            return jsonify({'error': 'No examples found in file'}), 400
        sampled = random.sample(texts, min(n, len(texts)))
        return jsonify({'examples': sampled})
    except FileNotFoundError:
        return jsonify({'error': f'File not found: {path}'}), 404
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(host="0.0.0.0", port=5000, debug=True)
