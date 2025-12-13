from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import joblib
import pandas as pd
import traceback
import requests
import os

app = Flask(__name__, static_folder='.')
CORS(app)

print("--- Server Starting ---")
FILE_ID = "1UbNdCxUXYhGghfIfpQD2x926IUJeyplv"
MODEL_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "mutawazen_rf.joblib")

def download_file_from_google_drive(file_id: str, destination: str) -> None:
    URL = "https://drive.google.com/uc?export=download"

    session = requests.Session()
    response = session.get(URL, params={"id": file_id}, stream=True, timeout=60)

    # إذا الملف كبير، Google Drive يعطي cookie باسم download_warning للتأكيد
    token = None
    for k, v in response.cookies.items():
        if k.startswith("download_warning"):
            token = v
            break

    if token:
        response = session.get(URL, params={"id": file_id, "confirm": token}, stream=True, timeout=60)

    response.raise_for_status()

    os.makedirs(os.path.dirname(destination) or ".", exist_ok=True)
    with open(destination, "wb") as f:
        for chunk in response.iter_content(32768):
            if chunk:
                f.write(chunk)

# حمّل الموديل إذا غير موجود
if not os.path.exists(MODEL_PATH):
    print("Model not found. Downloading from Google Drive...")
    download_file_from_google_drive(FILE_ID, MODEL_PATH)
    print("Model downloaded:", MODEL_PATH)

try:
    current_dir = os.path.dirname(os.path.abspath(__file__))
    model_path = os.path.join(current_dir, 'mutawazen_rf.joblib')
    saved_data = joblib.load(model_path)
    model = saved_data['model']
    features = saved_data['features']
    print("Model loaded successfully!")
    print(f"Model expects features: {features}")
except Exception as e:
    print(f"Error loading model: {e}")
    model = None
    features = []

@app.route('/')
def home():
    return send_from_directory('.', 'index.html')

@app.route('/<path:path>')
def static_files(path):
    return send_from_directory('.', path)

@app.route('/predict', methods=['POST'])
def predict():
    if not model:
        return jsonify({'error': 'Model not loaded'}), 500

    try:
        data = request.json
        raw_data = {
            'income': data.get('income'),
            'expenses': data.get('expenses'),
            'savings': data.get('savings'),
            'invest_amount': data.get('invest_amount'),
            'horizon': data.get('horizon'),
            'q1': data.get('q1'),
            'q2': data.get('q2'),
            'q3': data.get('q3')
        }
        input_df = pd.DataFrame([raw_data])
        
        try:
            final_input = input_df[features]
        except KeyError as e:
            return jsonify({'error': f"Model needs column: {e}"}), 500

        prediction = model.predict(final_input)[0]
        result_text = "low"
        if prediction == 0: result_text = "low"
        elif prediction == 1: result_text = "medium"
        elif prediction == 2: result_text = "high"
        
        return jsonify({'risk_level': result_text})

    except Exception as e:
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)
