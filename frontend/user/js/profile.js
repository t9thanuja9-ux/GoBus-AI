const LOGIN_PAGE = "login.html";

if (!getToken()) {
    location.href = LOGIN_PAGE;
}

function showProfile(user) {
    document.getElementById("profileTitle").textContent =
        user.role === "ADMIN" ? "Admin Profile" : "Passenger Profile";
    document.getElementById("profileName").textContent = user.fullName;
    document.getElementById("profileEmail").textContent = user.email;
    document.getElementById("profilePhone").textContent = user.phone;
    document.getElementById("profileRole").textContent =
        user.role === "ADMIN" ? "Admin" : "Passenger";
    document.getElementById("fullName").value = user.fullName;
    document.getElementById("phone").value = user.phone;
}

function handleAuthError(error) {
    if (error.status === 401 || error.status === 403) {
        clearLogin();
        location.href = LOGIN_PAGE;
        return true;
    }
    return false;
}

async function loadProfile() {
    try {
        const user = await userApi("/users/me");
        localStorage.setItem("gobusUser", JSON.stringify(user));
        showProfile(user);
    } catch (error) {
        if (!handleAuthError(error)) {
            showMessage("profileMessage", errorText(error), true);
        }
    }
}

document.getElementById("profileForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const fullName = document.getElementById("fullName").value.trim();
    const phone = document.getElementById("phone").value.trim();

    if (fullName.length < 3) {
        showMessage("profileMessage", "Full name must be at least 3 characters.", true);
        return;
    }

    if (!/^(\+94|0)7\d{8}$/.test(phone)) {
        showMessage("profileMessage", "Phone must be like 0771234567 or +94771234567.", true);
        return;
    }

    try {
        const user = await userApi("/users/me", "PUT", { fullName: fullName, phone: phone });
        localStorage.setItem("gobusUser", JSON.stringify(user));
        showProfile(user);
        showMessage("profileMessage", "Profile updated successfully.", false);
    } catch (error) {
        if (!handleAuthError(error)) {
            showMessage("profileMessage", errorText(error), true);
        }
    }
});

document.getElementById("logoutBtn").addEventListener("click", async function() {
    try {
        await userApi("/auth/logout", "POST");
    } catch (error) {
    }
    clearLogin();
    location.href = LOGIN_PAGE;
});

loadProfile();
