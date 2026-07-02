import pandas as pd
import numpy as np
import pickle
from sklearn.preprocessing import LabelEncoder, OneHotEncoder, StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.svm import SVC

# Load dataset
df = pd.read_csv('online_shoppers_intention.csv')

# Encode Weekend and Revenue using LabelEncoder
binary_encoder = LabelEncoder()
df['Weekend'] = binary_encoder.fit_transform(df['Weekend'])
revenue_encoder = LabelEncoder()
df['Revenue'] = revenue_encoder.fit_transform(df['Revenue'])

# Encode Month and VisitorType using OneHotEncoder
categorical_cols = ['Month', 'VisitorType']
encoder = OneHotEncoder(sparse_output=False, drop='first')
ohe_array = encoder.fit_transform(df[categorical_cols])
ohe_feature_names = encoder.get_feature_names_out(categorical_cols)

# DataFrame of encoded variables
encoded_df = pd.DataFrame(ohe_array, columns=ohe_feature_names, index=df.index)
df_encoded = pd.concat([df.drop(columns=categorical_cols), encoded_df], axis=1)

# Features and target
X = df_encoded.drop(columns=['Revenue'])
y = df_encoded['Revenue']

# Train/Test Split
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)

# Scaler for SVM
scaler = StandardScaler()
X_train_scaled = scaler.fit_transform(X_train)
X_test_scaled = scaler.transform(X_test)

# Train the models
dt_model = DecisionTreeClassifier(random_state=42, max_depth=6)
dt_model.fit(X_train, y_train)

rf_model = RandomForestClassifier(random_state=42, n_estimators=100, max_depth=8)
rf_model.fit(X_train, y_train)

svm_model = SVC(random_state=42, kernel='rbf', C=1.0, gamma='scale', probability=True)
svm_model.fit(X_train_scaled, y_train)

# Save everything
models_data = {
    'features': list(X_train.columns),
    'month_visitor_categories': [list(cats) for cats in encoder.categories_],
    'dt_model': dt_model,
    'rf_model': rf_model,
    'svm_model': svm_model,
    'scaler': scaler,
    'encoder': encoder,
    'binary_encoder': binary_encoder,
    'revenue_encoder': revenue_encoder
}

with open('model_data.pkl', 'wb') as f:
    pickle.dump(models_data, f)

print("¡Modelos y codificadores entrenados y guardados con éxito en 'model_data.pkl'!")
