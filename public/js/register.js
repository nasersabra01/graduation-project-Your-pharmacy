
// switch tabs
function switchTab(type, el) {
    document.getElementById('userForm').classList.remove('active');
    document.getElementById('pharmacyForm').classList.remove('active');
    document.getElementById(type === 'user' ? 'userForm' : 'pharmacyForm').classList.add('active');

    document.querySelectorAll('.register-tab').forEach(tab => tab.classList.remove('active'));
    if (el) el.classList.add('active');

    if (type === 'pharmacy' && window.pharmacyRegMapObj) {
        setTimeout(() => {
            const { map, engine } = window.pharmacyRegMapObj;
            if (engine === 'leaflet' && map && map.invalidateSize) {
                map.invalidateSize();
            } else if (engine === 'google' && window.google && window.google.maps) {
                google.maps.event.trigger(map, 'resize');
            }
        }, 150);
    }
}


const activeTab = '<%= typeof activeTab !== "undefined" ? activeTab : "user" %>';
if (activeTab === 'pharmacy') {
    const pharmBtn = document.querySelectorAll('.register-tab')[1];
    switchTab('pharmacy', pharmBtn);
}

// toggle password visibility
function togglePass(inputId, eyeId) {
    const input = document.getElementById(inputId);
    const eye = document.getElementById(eyeId);
    if (input.type === "password") {
        input.type = "text";
        eye.classList.replace("fa-eye", "fa-eye-slash");
    } else {
        input.type = "password";
        eye.classList.replace("fa-eye-slash", "fa-eye");
    }
}

function isInValid(input) {
    if (!input.value.trim()) {
        input.classList.add('is-invalid');
        return true;
    } else {
        input.classList.remove('is-invalid');
        return false;
    }
}


// pharmacy register
document.getElementById('pharmacyFormAjax').addEventListener('submit', async (e) => {
    e.preventDefault();

    const inputs = e.target.querySelectorAll('input,select');
    let hasError = false;
    inputs.forEach(input => {
        if (input.name === 'latitude' || input.name === 'longitude') return;
        if(isInValid(input)) hasError = true;
    });

    if(hasError) return;

    const pass= e.target.querySelector('[name="password"]').value;
    const pass2= e.target.querySelector('[name="password2"]').value;

    if(pass !== pass2){
        document.getElementById('errorMsg').textContent = 'كلمة المرور غير متطابقة.';
        return;
    }

    const formData = new FormData(e.target);

    const data = {
        pharmName: formData.get('pharmName'),
        owner: formData.get('owner'),
        email: formData.get('email'),
        phone: formData.get('phone'),
        city: formData.get('city'),
        address: formData.get('address'),
        license: formData.get('license'),
        password: formData.get('password'),
        password2: formData.get('password2'),
        latitude: formData.get('latitude'),
        longitude: formData.get('longitude')
    }

    const res = await fetch('/pharmRegister', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(data),
    });

    const result = await res.json();

    if (!result.success) {
        document.getElementById('errorMsg').textContent = result.msg;
    } else {
        window.location.href = result.redirect;
    }
})

// user register
document.getElementById('userFormAjax').addEventListener('submit', async (e) => {
    e.preventDefault();

    const inputs = e.target.querySelectorAll('input,select');
    let hasError = false;
    inputs.forEach(input => {
        if(isInValid(input)) hasError = true;
    });

    if(hasError) return;

    const pass= e.target.querySelector('[name="password"]').value;
    const pass2= e.target.querySelector('[name="password2"]').value;

    if(pass !== pass2) {
        document.getElementById('errorMsg').textContent = 'كلمة المرور غير متطابقة.';
        return;
    }

    const formData = new FormData(e.target);

    const data = {
        userName: formData.get('userName'),
        email: formData.get('email'),
        address: formData.get('address'),
        password: formData.get('password'),
        password2: formData.get('password2')
    }

    const res = await fetch('/userRegister', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
    });

    const result = await res.json();

    if (!result.success) {
        document.getElementById('errorMsg').textContent = result.msg;
    } else {
        window.location.href = result.redirect;
    }
});



