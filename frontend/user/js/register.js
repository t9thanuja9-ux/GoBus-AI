const registerForm = document.getElementById("registerForm");

registerForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const fullName = document.getElementById("fullName").value.trim();
    const email = document.getElementById("email").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    if (!fullName || !email || !phone || !password) {
        showMessage("registerMessage", "Please complete all fields.", true);
        return;
    }

    if (!/^\S+@\S+\.\S+$/.test(email)) {
        showMessage("registerMessage", "Email is not valid.", true);
        return;
    }

    if (!/^(\+94|0)7\d{8}$/.test(phone)) {
        showMessage("registerMessage", "Phone must be like 0771234567 or +94771234567.", true);
        return;
    }

    if (!/^(?=.*[A-Za-z])(?=.*\d).{8,50}$/.test(password)) {
        showMessage("registerMessage", "Password must be 8+ characters with letters and numbers.", true);
        return;
    }

    if (password !== confirmPassword) {
        showMessage("registerMessage", "Passwords do not match.", true);
        return;
    }

    const button = document.getElementById("registerBtn");
    button.disabled = true;

    try {
        await userApi("/auth/register", "POST", {
            fullName: fullName,
            email: email,
            phone: phone,
            password: password
        });
        location.href = "login.html?registered=1";
    } catch (error) {
        showMessage("registerMessage", errorText(error), true);
    }

    button.disabled = false;
});
