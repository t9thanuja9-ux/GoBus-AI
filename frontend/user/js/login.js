const loginForm = document.getElementById("loginForm");

if (getToken()) {
    goToHome(getCurrentUser());
}

if (new URLSearchParams(location.search).get("registered")) {
    showMessage("loginMessage", "Account created. Please log in.", false);
}

function goToHome(user) {
    if (user && user.role === "ADMIN") {
        location.href = "../admin/profile.html";
    } else {
        location.href = "profile.html";
    }
}

loginForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    if (!email || !password) {
        showMessage("loginMessage", "Please enter email and password.", true);
        return;
    }

    const button = document.getElementById("loginBtn");
    button.disabled = true;

    try {
        const data = await userApi("/auth/login", "POST", { email: email, password: password });
        saveLogin(data);
        goToHome(data.user);
    } catch (error) {
        showMessage("loginMessage", errorText(error), true);
    }

    button.disabled = false;
});
