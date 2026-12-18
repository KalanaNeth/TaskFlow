/* TaskFlow demo authentication.
   This front-end demo stores account details in localStorage.
   Do not use it for real users or sensitive information. */
const USERS_KEY = "taskflow_users";
const SESSION_KEY = "taskflow_session";

function readUsers() {
  try { return JSON.parse(localStorage.getItem(USERS_KEY)) || []; }
  catch { return []; }
}
function showMessage(element, message, isError = true) {
  if (!element) return;
  element.textContent = message;
  element.className = `form-message ${isError ? "error" : "success"}`;
}

const registerForm = document.getElementById("registerForm");
if (registerForm) {
  registerForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = document.getElementById("registerName").value.trim();
    const email = document.getElementById("registerEmail").value.trim().toLowerCase();
    const password = document.getElementById("registerPassword").value;
    const message = document.getElementById("registerMessage");
    if (!name || !email || password.length < 6) {
      showMessage(message, "Please complete all fields. Password must be at least 6 characters.");
      return;
    }
    const users = readUsers();
    if (users.some(user => user.email === email)) {
      showMessage(message, "An account with this email already exists. Please log in.");
      return;
    }
    users.push({ name, email, password });
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    localStorage.setItem(SESSION_KEY, JSON.stringify({ name, email }));
    window.location.href = "dashboard.html";
  });
}

const loginForm = document.getElementById("loginForm");
if (loginForm) {
  loginForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const email = document.getElementById("loginEmail").value.trim().toLowerCase();
    const password = document.getElementById("loginPassword").value;
    const user = readUsers().find(item => item.email === email && item.password === password);
    if (!user) {
      showMessage(document.getElementById("loginMessage"), "Email or password is incorrect. Check your details or create an account.");
      return;
    }
    localStorage.setItem(SESSION_KEY, JSON.stringify({ name: user.name, email: user.email }));
    window.location.href = "dashboard.html";
  });
}
