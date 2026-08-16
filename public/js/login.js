function showToast() {
    window.scrollTo({ left: 0, top: 0, behavior: 'smooth' });
    const t = document.getElementById('errorMsg');
    t.classList.add('show');
    setTimeout(() => t.classList.remove('show'), 3000);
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

// Remove invalid styling on input
document.querySelectorAll('#loginFormAjax input').forEach(input => {
    input.addEventListener('input', () => {
        if (input.value.trim()) {
            input.classList.remove('is-invalid');
        }
    });
});

document.getElementById('loginFormAjax').addEventListener('submit', async (e) => {
    e.preventDefault();

    const inputs = e.target.querySelectorAll('input');
    let hasError = false;
    inputs.forEach(input => {
        if (isInValid(input)) hasError = true;
    });

    if (hasError) {
        document.getElementById('errorMsg').textContent = 'يرجى إدخال جميع البيانات المطلوبة.';
        showToast();
        return;
    }

    const formData = new FormData(e.target);
    const data = {
        email: formData.get('email'),
        password: formData.get('password')
    };

    const btn = e.target.querySelector('.loginNow');
    const origText = btn.innerHTML;
    
    try {
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> جاري التحقق...';

        const res = await fetch('/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });

        const result = await res.json();

        if (!result.success) {
            btn.disabled = false;
            btn.innerHTML = origText;
            document.getElementById('errorMsg').textContent = result.msg;
            showToast();
        } else {
            window.location.href = result.redirect || '/';
        }
    } catch (err) {
        console.error(err);
        btn.disabled = false;
        btn.innerHTML = origText;
        document.getElementById('errorMsg').textContent = 'فشل الاتصال بالسيرفر. حاول مرة أخرى.';
        showToast();
    }
});
