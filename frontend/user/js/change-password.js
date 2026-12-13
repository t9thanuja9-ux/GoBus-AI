if (!getToken()) {
    location.href = "login.html";
}

document.getElementById("passwordForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const currentPassword = document.getElementById("currentPassword").value;
    const newPassword = document.getElementById("newPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    if (!currentPassword || !newPassword) {
        showMessage("passwordMessage", "Please complete all fields.", true);
        return;
    }

    if (!/^(?=.*[A-Za-z])(?=.*\d).{8,50}$/.test(newPassword)) {
        showMessage("passwordMessage", "Password must be 8+ characters with letters and numbers.", true);
        return;
    }

    if (newPassword !== confirmPassword) {
        showMessage("passwordMessage", "New passwords do not match.", true);
        return;
    }

    try {
        await userApi("/users/me/password", "PUT", {
            currentPassword: currentPassword,
            newPassword: newPassword
        });
        document.getElementById("passwordForm").reset();
        showMessage("passwordMessage", "Password changed successfully.", false);
    } catch (error) {
        if (error.status === 401) {
            clearLogin();
            location.href = "login.html";
            return;
        }
        showMessage("passwordMessage", errorText(error), true);
    }
});
