
// document.addEventListener('DOMContentLoaded', () => {

//     // ── Page Navigation ──────────────────────────────
//     const navItems = document.querySelectorAll('.nav-item[data-page]');
//     const pages = document.querySelectorAll('.page');
//     const pageTitle = document.getElementById('pageTitle');
//     const breadcrumb = document.getElementById('breadcrumbCurrent');

//     const pageTitles = {
//         overview: 'نظرة عامة',
//         alerts: 'التنبيهات',
//         inventory: 'إدارة المخزون',
//         sales: 'المبيعات والفواتير',
//         prescriptions: 'الوصفات الطبية',
//         suppliers: 'الموردون',
//         patients: 'سجلات المرضى',
//         reports: 'التقارير',
//         staff: 'الموظفون',
//         settings: 'الإعدادات',
//     };

//     function switchPage(pageId) {
//         pages.forEach(p => p.classList.remove('active'));
//         navItems.forEach(n => n.classList.remove('active'));
//         const target = document.getElementById('page-' + pageId);
//         if (target) target.classList.add('active');
//         navItems.forEach(n => { if (n.dataset.page === pageId) n.classList.add('active'); });
//         if (pageTitle) pageTitle.textContent = pageTitles[pageId] || pageId;
//         if (breadcrumb) breadcrumb.textContent = pageTitles[pageId] || pageId;
//         window.scrollTo({ top: 0, behavior: 'smooth' });
//     }

//     navItems.forEach(item => {
//         item.addEventListener('click', e => {
//             e.preventDefault();
//             switchPage(item.dataset.page);
//         });
//     });

//     // card-link shortcuts
//     document.querySelectorAll('[data-page]').forEach(el => {
//         if (!el.classList.contains('nav-item')) {
//             el.addEventListener('click', e => {
//                 e.preventDefault();
//                 switchPage(el.dataset.page);
//             });
//         }
//     });

//     // ── Current Date ─────────────────────────────────
//     const dateEl = document.getElementById('currentDate');
//     if (dateEl) {
//         const now = new Date();
//         const opts = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
//         dateEl.textContent = now.toLocaleDateString('ar-PS', opts);
//     }

//     // ── Sidebar Toggle (mobile) ───────────────────────
//     const toggleBtn = document.getElementById('sidebarToggle');
//     const sidebar = document.getElementById('sidebar');
//     const wrapper = document.getElementById('mainWrapper');
//     if (toggleBtn) {
//         toggleBtn.addEventListener('click', () => {
//             sidebar.classList.toggle('open');
//         });
//     }

//     // ── Bar chart animation ───────────────────────────
//     const bars = document.querySelectorAll('.bar');
//     bars.forEach((bar, i) => {
//         bar.style.animationDelay = `${i * 0.07}s`;
//     });

//     // ── Chip filters ─────────────────────────────────
//     document.querySelectorAll('.chip').forEach(chip => {
//         chip.addEventListener('click', () => {
//             const group = chip.closest('.card-actions, .alerts-filters');
//             if (group) {
//                 group.querySelectorAll('.chip').forEach(c => c.classList.remove('chip--active'));
//                 chip.classList.add('chip--active');
//             }
//         });
//     });

//     // ── RX Tabs ───────────────────────────────────────
//     document.querySelectorAll('.rx-tab').forEach(tab => {
//         tab.addEventListener('click', () => {
//             document.querySelectorAll('.rx-tab').forEach(t => t.classList.remove('rx-tab--active'));
//             tab.classList.add('rx-tab--active');
//         });
//     });

//     // ── Toggle switches ───────────────────────────────
//     document.querySelectorAll('.toggle input').forEach(chk => {
//         chk.addEventListener('change', () => {
//             const row = chk.closest('.toggle-row');
//             if (row) {
//                 const label = row.querySelector('span');
//                 if (label) {
//                     label.style.color = chk.checked ? 'var(--primary)' : '';
//                 }
//             }
//         });
//     });

//     // ── Notification bell highlight ───────────────────
//     const notifBtn = document.getElementById('notifBtn');
//     if (notifBtn) {
//         notifBtn.addEventListener('click', () => switchPage('alerts'));
//     }
//     const alertsNav = document.getElementById('alertsNavItem');
//     if (alertsNav) {
//         alertsNav.addEventListener('click', e => {
//             e.preventDefault();
//             switchPage('alerts');
//         });
//     }

// });
