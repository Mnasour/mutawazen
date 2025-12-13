from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import joblib
import pandas as pd
import traceback
import os
import gdown  
app = Flask(__name__, static_folder='.')
CORS(app)

print("--- Server Starting ---")

# ===== Google Drive model download (robust) =====
FILE_ID = "1UbNdCxUXYhGghfIfpQD2x926IUJeyplv"
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(CURRENT_DIR, "mutawazen_rf.joblib")

def ensure_model_file():
    # إذا موجود وحجمه معقول، خلاص
    if os.path.exists(MODEL_PATH):
        size = os.path.getsize(MODEL_PATH)
        print(f"Model file exists. Size={size} bytes")
        if size > 200_000:  # حد بسيط (≈200KB) - عدله لو موديلك أكبر بكثير
            return
        else:
            print("Model file seems too small. Re-downloading...")

    # نزّل من Drive
    url = f"https://drive.google.com/uc?id={FILE_ID}"
    print("Downloading model from Google Drive...")
    os.makedirs(CURRENT_DIR, exist_ok=True)

    out = gdown.download(url, MODEL_PATH, quiet=False, fuzzy=True)
    if not out or not os.path.exists(MODEL_PATH):
        raise RuntimeError("Download failed: model file was not created.")

    size = os.path.getsize(MODEL_PATH)
    print(f"Downloaded model. Size={size} bytes")

    if size <= 200_000:
        # غالبًا صار تنزيل صفحة/ملف غير صحيح
        raise RuntimeError(
            "Downloaded file is too small. غالبًا الرابط ليس Public أو تم تنزيل صفحة HTML بدل الملف."
        )

# ===== Load model =====
model = None
features = []

try:
    ensure_model_file()

    saved_data = joblib.load(MODEL_PATH)
    model = saved_data["model"]
    features = saved_data["features"]

    print("Model loaded successfully!")
    print(f"Model expects features: {features}")

except Exception as e:
    print("Error loading model:")
    traceback.print_exc()
    model = None
    features = []

# ===== Routes =====
@app.route("/")
def home():
    return send_from_directory(".", "index.html")

@app.route("/<path:path>")
def static_files(path):
    return send_from_directory(".", path)

@app.route("/predict", methods=["POST"])
def predict():
    if model is None:
        return jsonify({"error": "Model not loaded"}), 500

    try:
        data = request.json or {}
        raw_data = {
            "income": data.get("income"),
            "expenses": data.get("expenses"),
            "savings": data.get("savings"),
            "invest_amount": data.get("invest_amount"),
            "horizon": data.get("horizon"),
            "q1": data.get("q1"),
            "q2": data.get("q2"),
            "q3": data.get("q3"),
        }

        input_df = pd.DataFrame([raw_data])

        try:
            final_input = input_df[features]
        except KeyError as e:
            return jsonify({"error": f"Model needs column: {e}"}), 500

        prediction = model.predict(final_input)[0]

        if prediction == 0:
            result_text = "low"
        elif prediction == 1:
            result_text = "medium"
        else:
            result_text = "high"

        return jsonify({"risk_level": result_text})

    except Exception as e:
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port, debug=True)
