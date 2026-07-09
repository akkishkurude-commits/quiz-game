const loginBtn = document.getElementById("loginBtn");
const errorMsg = document.getElementById("errorMsg");

loginBtn.addEventListener("click", () => {
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  errorMsg.textContent = "";

  if (!email || !password) {
    errorMsg.textContent = "Please fill in all fields.";
    return;
  }

  fetch('http://localhost:5000/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  })
    .then(response => response.json())
    .then(data => {
      if (data.error) {
        errorMsg.textContent = data.error;
        return;
      }

      localStorage.setItem("quizUser", JSON.stringify({ id: data.userId, name: data.name }));
      window.location.href = "index.html";
    })
    .catch(error => {
      console.error('Login error:', error);
      errorMsg.textContent = "Something went wrong. Try again.";
    });
});