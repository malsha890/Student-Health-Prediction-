

from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd
import joblib

app = Flask(__name__)
CORS(app)  # allows the React dev server (a different port) to call this API

# Load model + preprocessing artifacts once, at startup

model = joblib.load("final_model.pkl")
preprocessing = joblib.load("preprocessing_maps.pkl")
feature_cols = joblib.load("feature_cols.pkl")

stress_map = preprocessing["stress_map"]          # {'low': 0, 'medium': 1, 'high': 2}
sleep_map = preprocessing["sleep_map"]            # {'poor': 0, 'average': 1, 'good': 2}
activity_map = preprocessing["activity_map"]      # {'sedentary': 0, 'moderate': 1, 'active': 2}
target_map = preprocessing["target_map"]          # {'fit': 0, 'unhealthy': 1, 'at-risk': 2}
reverse_target_map = {v: k for k, v in target_map.items()}

# The three nominal columns that were one-hot encoded with pd.get_dummies().
# These MUST match what existed in train.csv, in the same spelling, or the
# dummy column names won't line up with feature_cols.
NOMINAL_COLS = {
    "diet_type": ["balanced", "non-veg", "veg"],
    "smoking_alcohol": ["no", "occasional", "yes"],
    "gender": ["female", "male", "other"],
}

NUMERIC_FIELDS = [
    "sleep_duration", "heart_rate", "bmi", "calorie_expenditure",
    "step_count", "exercise_duration", "water_intake",
]


def preprocess_input(payload: dict) -> pd.DataFrame:
    """Turn one submitted JSON payload into a single-row DataFrame shaped
    exactly like the model's training data (same columns, same order)."""

    row = {field: float(payload[field]) for field in NUMERIC_FIELDS}

    row["stress_level"] = stress_map[payload["stress_level"]]
    row["sleep_quality"] = sleep_map[payload["sleep_quality"]]
    row["physical_activity_level"] = activity_map[payload["physical_activity_level"]]

    # Manual one-hot encoding: same result as pd.get_dummies(), but done
    # for one row so it can't accidentally produce different columns than
    # what the model was trained on.
    for col, categories in NOMINAL_COLS.items():
        chosen = payload[col]
        for cat in categories:
            row[f"{col}_{cat}"] = 1 if chosen == cat else 0

    df = pd.DataFrame([row])
    df = df.reindex(columns=feature_cols, fill_value=0)
    return df


@app.route("/api/predict", methods=["POST"])
def predict():
    payload = request.get_json(force=True)

    try:
        X = preprocess_input(payload)
    except KeyError as e:
        return jsonify({"error": f"Missing or invalid field: {e}"}), 400

    pred_class = int(model.predict(X)[0])
    pred_proba = model.predict_proba(X)[0]

    result = {
        "label": reverse_target_map[pred_class],
        "probabilities": {
            reverse_target_map[i]: round(float(p) * 100, 1)
            for i, p in enumerate(pred_proba)
        },
    }
    return jsonify(result)


@app.route("/api/health", methods=["GET"])
def health():
    """Simple check you can hit in a browser to confirm the API is up."""
    return jsonify({"status": "ok"})


if __name__ == "__main__":
    app.run(debug=True, port=5001)
