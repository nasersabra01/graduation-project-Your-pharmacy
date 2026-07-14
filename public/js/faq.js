document.querySelectorAll('.faq-question').forEach(question => {
    question.addEventListener('click', () => {
        const item = question.closest('.faq-item');
        const answer = item.querySelector('.faq-answer');

        // إغلاق كل العناصر الأخرى
        document.querySelectorAll('.faq-item').forEach(other => {
            if (other !== item) {
                const otherAnswer = other.querySelector('.faq-answer');
                other.classList.remove('active');
                otherAnswer.style.height = 0;
                otherAnswer.style.padding = '0 20px';
            }
        });

        // فتح / إغلاق الحالي
        if (item.classList.contains('active')) {
            item.classList.remove('active');
            answer.style.height = 0;
            answer.style.padding = '0 20px';
        } else {
            item.classList.add('active');
            answer.style.height = answer.scrollHeight + 'px';
            answer.style.padding = '10px 20px 20px';
        }
    });
});
