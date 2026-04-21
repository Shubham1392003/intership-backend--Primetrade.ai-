// Auth Page Logic

// Check if already logged in
if (api.accessToken && api.user) {
    window.location.href = 'dashboard.html';
  }
  
  function switchTab(tab) {
    document.getElementById('tab-login').classList.remove('active');
    document.getElementById('tab-register').classList.remove('active');
    document.getElementById(`tab-${tab}`).classList.add('active');
  
    document.getElementById('panel-login').classList.add('hidden');
    document.getElementById('panel-register').classList.add('hidden');
    document.getElementById(`panel-${tab}`).classList.remove('hidden');
  }
  
  function togglePassword(id, btn) {
    const input = document.getElementById(id);
    if (input.type === 'password') {
      input.type = 'text';
      btn.textContent = '🔒';
    } else {
      input.type = 'password';
      btn.textContent = '👁';
    }
  }
  
  // Password strength monitor
  document.getElementById('reg-password')?.addEventListener('input', function(e) {
    const pw = e.target.value;
    const strengthIndicator = document.getElementById('pw-strength');
    strengthIndicator.className = 'password-strength';
    
    if (pw.length === 0) return;
    
    let strength = 0;
    if (pw.length > 7) strength++;
    if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) strength++;
    if (/[0-9]/.test(pw) && /[^A-Za-z0-9]/.test(pw)) strength++;
  
    if (strength === 1) strengthIndicator.classList.add('strength-weak');
    else if (strength === 2) strengthIndicator.classList.add('strength-medium');
    else if (strength === 3) strengthIndicator.classList.add('strength-strong');
  });
  
  async function handleLogin(e) {
    e.preventDefault();
    const btn = document.getElementById('login-btn');
    const loader = btn.querySelector('.btn-loader');
    const text = btn.querySelector('.btn-text');
    
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
  
    try {
      loader.classList.remove('hidden');
      text.classList.add('hidden');
      
      const res = await api.login(email, password);
      showToast('Login successful!', 'success');
      setTimeout(() => {
        window.location.href = 'dashboard.html';
      }, 500);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      loader.classList.add('hidden');
      text.classList.remove('hidden');
    }
  }
  
  async function handleRegister(e) {
    e.preventDefault();
    const btn = document.getElementById('register-btn');
    const loader = btn.querySelector('.btn-loader');
    const text = btn.querySelector('.btn-text');
    
    const name = document.getElementById('reg-name').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;
  
    try {
      loader.classList.remove('hidden');
      text.classList.add('hidden');
      
      await api.register(name, email, password);
      showToast('Registration successful!', 'success');
      setTimeout(() => {
        window.location.href = 'dashboard.html';
      }, 500);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      loader.classList.add('hidden');
      text.classList.remove('hidden');
    }
  }
