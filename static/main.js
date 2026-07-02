document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const form = document.getElementById('prediction-form');
    const loader = document.getElementById('loader');
    
    // Sliders
    const sliders = ['BounceRates', 'ExitRates', 'PageValues', 'SpecialDay'];
    
    // Quick Profile Buttons
    const btnBuyer = document.getElementById('btn-buyer');
    const btnBouncer = document.getElementById('btn-bouncer');
    const btnShopper = document.getElementById('btn-shopper');
    
    // Verdict Elements
    const verdictContainer = document.getElementById('verdict-container');
    const verdictIcon = document.getElementById('verdict-icon');
    const verdictText = document.getElementById('verdict-text');
    
    // Model Indicators
    const models = {
        dt: {
            fill: document.getElementById('fill-dt'),
            val: document.getElementById('val-dt'),
            badge: document.getElementById('badge-dt'),
            card: document.getElementById('card-dt')
        },
        rf: {
            fill: document.getElementById('fill-rf'),
            val: document.getElementById('val-rf'),
            badge: document.getElementById('badge-rf'),
            card: document.getElementById('card-rf')
        },
        svm: {
            fill: document.getElementById('fill-svm'),
            val: document.getElementById('val-svm'),
            badge: document.getElementById('badge-svm'),
            card: document.getElementById('card-svm')
        }
    };

    // Constant for circle circumference (2 * pi * r = 2 * 3.14159 * 45 = 282.74 -> 283)
    const CIRCUMFERENCE = 283;

    // Sychronize slider texts
    sliders.forEach(id => {
        const slider = document.getElementById(id);
        const output = document.getElementById(`val-${id}`);
        
        const updateOutputValue = () => {
            if (id === 'BounceRates' || id === 'ExitRates') {
                output.textContent = `${(parseFloat(slider.value) * 100).toFixed(1)}%`;
            } else {
                output.textContent = parseFloat(slider.value).toFixed(1);
            }
        };

        slider.addEventListener('input', updateOutputValue);
        updateOutputValue(); // Init on load
    });

    // Populate inputs from profiles
    const loadProfile = (profile) => {
        Object.keys(profile).forEach(key => {
            const el = document.getElementById(key);
            if (el) {
                el.value = profile[key];
                // Dispatch input event for sliders
                el.dispatchEvent(new Event('input'));
            }
        });
    };

    // Profiles Data
    const profiles = {
        buyer: {
            Administrative: 4,
            Administrative_Duration: 150.0,
            Informational: 2,
            Informational_Duration: 80.0,
            ProductRelated: 40,
            ProductRelated_Duration: 1800.0,
            BounceRates: 0.0,
            ExitRates: 0.01,
            PageValues: 64.0,
            SpecialDay: 0.0,
            Month: 'Nov',
            VisitorType: 'Returning_Visitor',
            Weekend: 'true',
            OperatingSystems: 2,
            Browser: 2,
            Region: 1,
            TrafficType: 2
        },
        bouncer: {
            Administrative: 0,
            Administrative_Duration: 0.0,
            Informational: 0,
            Informational_Duration: 0.0,
            ProductRelated: 1,
            ProductRelated_Duration: 0.0,
            BounceRates: 0.2,
            ExitRates: 0.2,
            PageValues: 0.0,
            SpecialDay: 0.0,
            Month: 'May',
            VisitorType: 'Returning_Visitor',
            Weekend: 'false',
            OperatingSystems: 3,
            Browser: 2,
            Region: 3,
            TrafficType: 1
        },
        shopper: {
            Administrative: 2,
            Administrative_Duration: 20.0,
            Informational: 0,
            Informational_Duration: 0.0,
            ProductRelated: 15,
            ProductRelated_Duration: 300.0,
            BounceRates: 0.03,
            ExitRates: 0.05,
            PageValues: 0.0,
            SpecialDay: 0.0,
            Month: 'June',
            VisitorType: 'New_Visitor',
            Weekend: 'true',
            OperatingSystems: 1,
            Browser: 1,
            Region: 4,
            TrafficType: 3
        }
    };

    btnBuyer.addEventListener('click', () => loadProfile(profiles.buyer));
    btnBouncer.addEventListener('click', () => loadProfile(profiles.bouncer));
    btnShopper.addEventListener('click', () => loadProfile(profiles.shopper));

    // Handle Form Submit
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        loader.classList.remove('hidden');

        // Gather Form Data
        const formData = new FormData(form);
        const data = {};
        formData.forEach((value, key) => {
            // Convert to boolean for Weekend
            if (key === 'Weekend') {
                data[key] = value === 'true';
            } else {
                data[key] = value;
            }
        });

        try {
            const response = await fetch('/predict', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();
            loader.classList.add('hidden');

            if (result.success) {
                updateDashboard(result.predictions);
            } else {
                alert(`Error del servidor: ${result.error}`);
            }
        } catch (error) {
            loader.classList.add('hidden');
            alert(`Ocurrió un error de conexión: ${error.message}`);
        }
    });

    // Update gauges, values, and styles based on predictions
    const updateDashboard = (predictions) => {
        let buyVotes = 0;
        
        // Loop over the three models
        const keys = {
            decision_tree: 'dt',
            random_forest: 'rf',
            svm: 'svm'
        };

        Object.keys(keys).forEach(predKey => {
            const modelKey = keys[predKey];
            const predInfo = predictions[predKey];
            const prob = predInfo.probability;
            const predVal = predInfo.prediction;
            const label = predInfo.label;
            
            if (predVal === 1) buyVotes++;

            // Update Badge
            const badge = models[modelKey].badge;
            badge.textContent = label;
            if (predVal === 1) {
                badge.className = 'badge buy';
            } else {
                badge.className = 'badge nobuy';
            }

            // Update Gauge value (percentage text)
            models[modelKey].val.textContent = `${(prob * 100).toFixed(0)}%`;

            // Update Gauge Circle fill (SVG dashoffset)
            const offset = CIRCUMFERENCE - (prob * CIRCUMFERENCE);
            models[modelKey].fill.style.strokeDashoffset = offset;
        });

        // Set Final Verdict Card style and text
        verdictContainer.className = 'card verdict-card'; // Clear classes
        
        // Majority voting (at least 2 models predict Purchase)
        if (buyVotes >= 2) {
            verdictContainer.classList.add('success-state');
            verdictIcon.textContent = '💰';
            verdictText.innerHTML = `<strong>INTENCIÓN DE COMPRA ALTA</strong><br>El usuario muestra un comportamiento altamente propenso a realizar una compra (${buyVotes}/3 modelos concuerdan).`;
        } else {
            verdictContainer.classList.add('danger-state');
            verdictIcon.textContent = '🛒';
            verdictText.innerHTML = `<strong>INTENCIÓN DE COMPRA BAJA</strong><br>Es probable que el usuario abandone el sitio sin comprar (${3 - buyVotes}/3 modelos concuerdan).`;
        }

        // Apply a little animation to the verdict icon
        verdictIcon.style.animation = 'none';
        setTimeout(() => {
            verdictIcon.style.animation = 'pulse 0.5s ease-in-out';
        }, 10);
    };
});
