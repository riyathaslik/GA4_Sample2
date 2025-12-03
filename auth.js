// Basic frontend-only auth demo using localStorage (replace with real backend in production)
document.addEventListener('DOMContentLoaded', () => {
  const tabSignin = document.getElementById('tab-signin');
  const tabSignup = document.getElementById('tab-signup');
  const formSignin = document.getElementById('form-signin');
  const formSignup = document.getElementById('form-signup');
  const authMessage = document.getElementById('auth-message');
  const goDashboard = document.getElementById('go-dashboard');

  function showTab(which){
    tabSignin.classList.toggle('active', which === 'signin');
    tabSignup.classList.toggle('active', which === 'signup');
    formSignin.classList.toggle('active', which === 'signin');
    formSignup.classList.toggle('active', which === 'signup');
    authMessage.textContent = '';
  }

  tabSignin.onclick = () => showTab('signin');
  tabSignup.onclick = () => showTab('signup');

  // Signup
  formSignup.addEventListener('submit', e => {
    e.preventDefault();
    const name = document.getElementById('signup-name').value.trim();
    const email = document.getElementById('signup-email').value.trim().toLowerCase();
    const password = document.getElementById('signup-password').value;
    if (!email || password.length < 6){ authMessage.textContent = 'Please enter valid email & password (>=6 chars).'; return; }
    const users = JSON.parse(localStorage.getItem('agri_users')||'{}');
    if (users[email]){ authMessage.textContent = 'Account already exists. Please sign in.'; return; }
    users[email] = { name, email, password };
    localStorage.setItem('agri_users', JSON.stringify(users));
    authMessage.style.color = 'green';
    authMessage.textContent = 'Account created! You can sign in now.';
    setTimeout(()=> { authMessage.style.color=''; showTab('signin'); }, 900);
  });

  // Signin
  formSignin.addEventListener('submit', e => {
    e.preventDefault();
    const email = document.getElementById('signin-email').value.trim().toLowerCase();
    const password = document.getElementById('signin-password').value;
    const users = JSON.parse(localStorage.getItem('agri_users')||'{}');
    if (users[email] && users[email].password === password){
      localStorage.setItem('agri_current', JSON.stringify(users[email]));
      window.location.href = 'dashboard.html';
    } else {
      authMessage.style.color = 'crimson';
      authMessage.textContent = 'Invalid credentials.';
    }
  });

  // Go to dashboard (demo button)
  goDashboard.addEventListener('click', (e) => {
    // create demo user if none
    const users = JSON.parse(localStorage.getItem('agri_users')||'{}');
    if (!Object.keys(users).length){
      users['demo@agri.local'] = { name:'Demo Farmer', email:'demo@agri.local', password:'demo123' };
      localStorage.setItem('agri_users', JSON.stringify(users));
    }
  });
});
