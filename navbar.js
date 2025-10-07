const isSuperuser = localStorage.getItem('isSuperuser');

const superuserDashboardLink = document.getElementById('superuser-dashboard-link');
const loginButton = document.getElementById('login-button');
const signupButton = document.getElementById('signup-button');
const logoutButton = document.getElementById('logout-button');

if (isSuperuser === 'true') {
    if (superuserDashboardLink) {
        superuserDashboardLink.style.display = 'list-item';
    }
    if (loginButton) {
        loginButton.style.display = 'none';
    }
    if (signupButton) {
        signupButton.style.display = 'none';
    }
    if (logoutButton) {
        logoutButton.style.display = 'block';
    }
} else {
    if (superuserDashboardLink) {
        superuserDashboardLink.style.display = 'none';
    }
    if (loginButton) {
        loginButton.style.display = 'block';
    }
    if (signupButton) {
        signupButton.style.display = 'block';
    }
    if (logoutButton) {
        logoutButton.style.display = 'none';
    }
}

// Dynamically load navbar.css
fetch('navbar.css')
    .then(response => response.text())
    .then(cssData => {
        const style = document.createElement('style');
        style.innerHTML = cssData;
        document.head.appendChild(style);
    });

if (logoutButton) {
    logoutButton.addEventListener('click', () => {
        localStorage.removeItem('isSuperuser');
        window.location.href = '/login.html';
    });
}

// Toggle for responsive navbar
    const navbarToggler = document.querySelector('.navbar-toggler');
    const navbarCollapse = document.querySelector('.navbar-collapse');

    if (navbarToggler && navbarCollapse) {
        navbarToggler.addEventListener('click', () => {
            navbarCollapse.classList.toggle('show');
        });
    }