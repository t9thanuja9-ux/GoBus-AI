const registerForm = document.getElementById("registerForm");

registerForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const fullName = document.getElementById("fullName").value.trim();
    const email = document.getElementById("email").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    // Validate required fields
    if (!fullName || !email || !phone || !password || !confirmPassword) {
        showMessage("registerMessage", "Please complete all fields.", true);
        return;
    }

    // Validate email
    if (!/^\S+@\S+\.\S+$/.test(email)) {
        showMessage("registerMessage", "Email is not valid.", true);
        return;
    }

    // Validate Sri Lankan phone number
    if (!/^(\+94|0)7\d{8}$/.test(phone)) {
        showMessage(
            "registerMessage",
            "Phone must be like 0771234567 or +94771234567.",
            true
        );
        return;
    }

    // Validate password
    if (!/^(?=.*[A-Za-z])(?=.*\d).{8,50}$/.test(password)) {
        showMessage(
            "registerMessage",
            "Password must be 8+ characters with letters and numbers.",
            true
        );
        return;
    }

    // Confirm password
    if (password !== confirmPassword) {
        showMessage("registerMessage", "Passwords do not match.", true);
        return;
    }

    const button = document.getElementById("registerBtn");
    button.disabled = true;
    button.textContent = "Registering...";

    try {
        await userApi("/auth/register", "POST", {
            fullName: fullName,
            email: email,
            phone: phone,
            password: password
        });

        // Redirect to User Login after successful registration
        location.href = "login.html?role=USER&registered=1";

    } catch (error) {
        showMessage("registerMessage", errorText(error), true);

    } finally {
        button.disabled = false;
        button.textContent = "Register";
    }
});