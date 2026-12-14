const loginForm = document.getElementById("loginForm");

const params = new URLSearchParams(location.search);
const selectedRole = (params.get("role") || "").toUpperCase();

const loginTitle = document.getElementById("loginTitle");
const roleHeading = document.getElementById("roleHeading");
const registerLink = document.getElementById("registerLink");

// Redirect if no role is selected
if (selectedRole !== "USER" && selectedRole !== "ADMIN") {
    location.replace("role-selection.html");
}

// Display selected account type
if (selectedRole === "ADMIN") {
    loginTitle.textContent = "Admin Login";
    roleHeading.textContent = "Administrator Access";
    registerLink.style.display = "none";
} else {
    loginTitle.textContent = "User Login";
    roleHeading.textContent = "Welcome Back!";
    registerLink.style.display = "block";
    registerLink.querySelector("a").href = "register.html";
}

// Redirect according to actual account role
function goToHome(user) {
    if (user.role === "ADMIN") {
        location.href = "../admin/profile.html";
    } else {
        location.href = "profile.html";
    }
}

// Check existing login session
if (getToken()) {
    const currentUser = getCurrentUser();

    if (currentUser && currentUser.role === selectedRole) {
        goToHome(currentUser);
    } else {
        clearLogin();
    }
}

// Registration success message
if (params.get("registered") === "1") {
    showMessage(
        "loginMessage",
        "Account created successfully. Please log in.",
        false
    );
}

// Login form submission
loginForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    if (!email || !password) {
        showMessage(
            "loginMessage",
            "Please enter email and password.",
            true
        );
        return;
    }

    const button = document.getElementById("loginBtn");

    button.disabled = true;
    button.textContent = "Logging in...";

    try {

        const data = await userApi("/auth/login", "POST", {
            email: email,
            password: password
        });

        // Check actual backend role
        if (!data.user || data.user.role !== selectedRole) {

            clearLogin();

            showMessage(
                "loginMessage",
                "This account does not match the selected account type.",
                true
            );

            return;
        }

        saveLogin(data);

        goToHome(data.user);

    } catch (error) {

        showMessage(
            "loginMessage",
            errorText(error),
            true
        );

    } finally {

        button.disabled = false;
        button.textContent = "Login";

    }

});