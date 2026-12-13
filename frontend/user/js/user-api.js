const USER_API = "http://localhost:8081/api";

function getToken() {
    return localStorage.getItem("gobusToken");
}

function getCurrentUser() {
    return JSON.parse(localStorage.getItem("gobusUser") || "null");
}

function saveLogin(data) {
    localStorage.setItem("gobusToken", data.token);
    localStorage.setItem("gobusUser", JSON.stringify(data.user));
}

function clearLogin() {
    localStorage.removeItem("gobusToken");
    localStorage.removeItem("gobusUser");
}

async function userApi(path, method, body) {
    const headers = { "Content-Type": "application/json" };
    const token = getToken();

    if (token) {
        headers["Authorization"] = "Bearer " + token;
    }

    let response;

    try {
        response = await fetch(USER_API + path, {
            method: method || "GET",
            headers: headers,
            body: body ? JSON.stringify(body) : undefined
        });
    } catch (e) {
        throw { status: 0, message: "Cannot connect to the server. Is user-service running?" };
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw { status: response.status, message: data.message || "Request failed", errors: data.errors };
    }

    return data;
}

function errorText(error) {
    if (error.errors) {
        return Object.values(error.errors).join(" | ");
    }
    return error.message;
}

function showMessage(id, text, isError) {
    const box = document.getElementById(id);
    box.textContent = text;
    box.className = isError ? "form-message error" : "form-message";
}
