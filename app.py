import os
import pickle
import pandas as pd
from flask import Flask, request, jsonify, send_from_directory

app = Flask(__name__, static_folder='static')

# Load the models and preprocessors
MODEL_FILE = 'model_data.pkl'
if not os.path.exists(MODEL_FILE):
    raise FileNotFoundError(f"El archivo {MODEL_FILE} no existe. Por favor ejecuta 'python inspect_data.py' primero.")

with open(MODEL_FILE, 'rb') as f:
    models_data = pickle.load(f)

# Extract models and preprocessors
features_list = models_data['features']
dt_model = models_data['dt_model']
rf_model = models_data['rf_model']
svm_model = models_data['svm_model']
scaler = models_data['scaler']
encoder = models_data['encoder']
binary_encoder = models_data['binary_encoder']

@app.route('/')
def index():
    return send_from_directory(app.static_folder, 'index.html')

@app.route('/static/<path:path>')
def send_static(path):
    return send_from_directory(app.static_folder, path)

@app.route('/predict', methods=['POST'])
def predict():
    try:
        data = request.json
        if not data:
            return jsonify({'error': 'No se recibieron datos de entrada'}), 400

        # Construct input dict and convert to appropriate types
        input_dict = {
            'Administrative': int(data.get('Administrative', 0)),
            'Administrative_Duration': float(data.get('Administrative_Duration', 0.0)),
            'Informational': int(data.get('Informational', 0)),
            'Informational_Duration': float(data.get('Informational_Duration', 0.0)),
            'ProductRelated': int(data.get('ProductRelated', 0)),
            'ProductRelated_Duration': float(data.get('ProductRelated_Duration', 0.0)),
            'BounceRates': float(data.get('BounceRates', 0.0)),
            'ExitRates': float(data.get('ExitRates', 0.0)),
            'PageValues': float(data.get('PageValues', 0.0)),
            'SpecialDay': float(data.get('SpecialDay', 0.0)),
            'OperatingSystems': int(data.get('OperatingSystems', 1)),
            'Browser': int(data.get('Browser', 1)),
            'Region': int(data.get('Region', 1)),
            'TrafficType': int(data.get('TrafficType', 1)),
            'Weekend': bool(data.get('Weekend', False)),
            'Month': str(data.get('Month', 'Feb')),
            'VisitorType': str(data.get('VisitorType', 'Returning_Visitor'))
        }

        # Create DataFrame
        df_input = pd.DataFrame([input_dict])

        # Encode Weekend
        df_input['Weekend'] = binary_encoder.transform(df_input['Weekend'])

        # Encode Month & VisitorType using OneHotEncoder
        categorical_cols = ['Month', 'VisitorType']
        ohe_array = encoder.transform(df_input[categorical_cols])
        ohe_feature_names = encoder.get_feature_names_out(categorical_cols)
        ohe_df = pd.DataFrame(ohe_array, columns=ohe_feature_names, index=df_input.index)

        # Concatenate numerical features and one-hot encoded features
        df_input_encoded = pd.concat([df_input.drop(columns=categorical_cols), ohe_df], axis=1)

        # Reorder to match features list
        df_input_encoded = df_input_encoded[features_list]

        # 1. Decision Tree Prediction
        dt_pred = int(dt_model.predict(df_input_encoded)[0])
        dt_prob = float(dt_model.predict_proba(df_input_encoded)[0][1])

        # 2. Random Forest Prediction
        rf_pred = int(rf_model.predict(df_input_encoded)[0])
        rf_prob = float(rf_model.predict_proba(df_input_encoded)[0][1])

        # 3. SVM Prediction (requires scaling)
        df_input_scaled = scaler.transform(df_input_encoded)
        svm_pred = int(svm_model.predict(df_input_scaled)[0])
        svm_prob = float(svm_model.predict_proba(df_input_scaled)[0][1])

        response = {
            'success': True,
            'predictions': {
                'decision_tree': {
                    'prediction': dt_pred,
                    'probability': dt_prob,
                    'label': 'Compra' if dt_pred == 1 else 'No Compra'
                },
                'random_forest': {
                    'prediction': rf_pred,
                    'probability': rf_prob,
                    'label': 'Compra' if rf_pred == 1 else 'No Compra'
                },
                'svm': {
                    'prediction': svm_pred,
                    'probability': svm_prob,
                    'label': 'Compra' if svm_pred == 1 else 'No Compra'
                }
            }
        }
        return jsonify(response)

    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

if __name__ == '__main__':
    print("Iniciando servidor de predicción de intención de compra...")
    print("Accede a http://127.0.0.1:5000 en tu navegador.")
    app.run(host='127.0.0.1', port=5000, debug=True)
