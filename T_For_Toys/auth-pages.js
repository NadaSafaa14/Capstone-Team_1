/**
 * Auth pages (login, signup) – no user data stored in front-end.
 * All auth is done via fetch() to backend: POST /api/auth/login, POST /api/auth/signup.
 */
(function () {
  const defaultHeaders = { "Content-Type": "application/json" };
  const fetchOpts = { credentials: "include" };

  function clearErrors(form) {
    form.querySelectorAll(".field-error").forEach(el => { el.textContent = ""; });
    const formErr = form.querySelector(".form-error");
    if (formErr) formErr.textContent = "";
  }

  function setFieldError(id, message) {
    const el = document.getElementById(id);
    if (el) el.textContent = message;
  }

  function setFormError(form, message) {
    const el = form.querySelector(".form-error");
    if (el) el.textContent = message;
  }

  // Login form
  const loginForm = document.getElementById("login-form");
  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      clearErrors(loginForm);
      const email = loginForm.email.value.trim();
      const password = loginForm.password.value;
      let valid = true;
      if (!email) {
        setFieldError("login-email-error", "Email is required.");
        valid = false;
      }
      if (!password) {
        setFieldError("login-password-error", "Password is required.");
        valid = false;
      }
      if (!valid) return;

      try {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: defaultHeaders,
          body: JSON.stringify({ email, password }),
          ...fetchOpts
        });
        const data = res.ok ? await res.json().catch(() => ({})) : null;
        if (!res.ok) {
          setFormError(loginForm, data?.message || "Login failed. Check your email and password.");
          return;
        }
        window.location.href = "index.html";
      } catch (err) {
        console.error(err);
        setFormError(loginForm, "Something went wrong. Please try again.");
      }
    });
  }

  // Signup form – validation for required fields and confirm password
  const signupForm = document.getElementById("signup-form");
  if (signupForm) {
    signupForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      clearErrors(signupForm);
      const fullName = signupForm.fullName.value.trim();
      const email = signupForm.email.value.trim();
      const password = signupForm.password.value;
      const confirmPassword = signupForm.confirmPassword.value;
      let valid = true;

      if (!fullName) {
        setFieldError("signup-name-error", "Full name is required.");
        valid = false;
      }
      if (!email) {
        setFieldError("signup-email-error", "Email is required.");
        valid = false;
      }
      if (!password) {
        setFieldError("signup-password-error", "Password is required.");
        valid = false;
      } else if (password.length < 6) {
        setFieldError("signup-password-error", "Password must be at least 6 characters.");
        valid = false;
      }
      if (!confirmPassword) {
        setFieldError("signup-confirm-error", "Please confirm your password.");
        valid = false;
      } else if (password !== confirmPassword) {
        setFieldError("signup-confirm-error", "Passwords do not match.");
        valid = false;
      }
      if (!valid) return;

      try {
        const res = await fetch("/api/auth/signup", {
          method: "POST",
          headers: defaultHeaders,
          body: JSON.stringify({ fullName, email, password }),
          ...fetchOpts
        });
        const data = res.ok ? await res.json().catch(() => ({})) : null;
        if (!res.ok) {
          setFormError(signupForm, data?.message || "Sign up failed. Please try again.");
          return;
        }
        window.location.href = "login.html";
      } catch (err) {
        console.error(err);
        setFormError(signupForm, "Something went wrong. Please try again.");
      }
    });
  }
})();
