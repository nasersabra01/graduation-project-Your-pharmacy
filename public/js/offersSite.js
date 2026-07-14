const phones = document.querySelectorAll(".copyPhone");

phones.forEach(phone => {
    const originalText = phone.innerText;

    phone.addEventListener("click", () => {
        navigator.clipboard.writeText(originalText);

        phone.innerText = "✔ تم النسخ";

        setTimeout(() => {
            phone.innerText = originalText;
        }, 3000);
    });
});
