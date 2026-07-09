const signupBtn = document.getElementById("signupBtn");
const btnText = document.getElementById("btnText");
const errorMsg = document.getElementById("errorMsg");
const togglePassword = document.getElementById("togglePassword");
const passwordInput = document.getElementById("password");

// Toggle show/hide password
togglePassword.addEventListener("click", () => {
  const isHidden = passwordInput.type === "password";
  passwordInput.type = isHidden ? "text" : "password";
  togglePassword.textContent = isHidden ? "🙈" : "👁️";
});

signupBtn.addEventListener("click", () => {
  const name = document.getElementById("name").value.trim();
  const email = document.getElementById("email").value.trim();
  const password = passwordInput.value;

  errorMsg.textContent = "";

  if (!name || !email || !password) {
    errorMsg.textContent = "Please fill in all fields.";
    return;
  }

  // Show loading state
  signupBtn.disabled = true;
  btnText.textContent = "Creating account...";

  fetch('http://localhost:5000/api/signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password })
  })
    .then(response => response.json())
    .then(data => {
      if (data.error) {
        errorMsg.textContent = data.error;
        signupBtn.disabled = false;
        btnText.textContent = "Sign Up";
        return;
      }

      localStorage.setItem("quizUser", JSON.stringify({ id: data.userId, name: data.name }));
      window.location.href = "index.html";
    })
    .catch(error => {
      console.error('Signup error:', error);
      errorMsg.textContent = "Something went wrong. Try again.";
      signupBtn.disabled = false;
      btnText.textContent = "Sign Up";
    });
});