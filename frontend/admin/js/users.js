const LOGIN_PAGE = "../user/login.html";
const me = getCurrentUser();

if (!getToken() || !me || me.role !== "ADMIN") {
    location.href = LOGIN_PAGE;
}

const usersTable = document.getElementById("usersTable");

function handleError(error) {
    if (error.status === 401) {
        clearLogin();
        location.href = LOGIN_PAGE;
        return;
    }
    showMessage("usersMessage", errorText(error), true);
}

function makeButton(text, className, onClick) {
    const button = document.createElement("button");
    button.textContent = text;
    button.className = className;
    button.addEventListener("click", onClick);
    return button;
}

function renderUsers(users) {
    usersTable.innerHTML = "";

    if (users.length === 0) {
        usersTable.innerHTML = '<tr><td colspan="7">No users found.</td></tr>';
        return;
    }

    users.forEach(user => {
        const row = document.createElement("tr");

        [user.id, user.fullName, user.email, user.phone, user.role].forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        const statusCell = document.createElement("td");
        statusCell.textContent = user.active ? "Active" : "Disabled";
        statusCell.className = user.active ? "badge-active" : "badge-disabled";
        row.appendChild(statusCell);

        const actionCell = document.createElement("td");

        if (user.id === me.id) {
            actionCell.textContent = "You";
        } else {
            actionCell.appendChild(makeButton(
                user.active ? "Disable" : "Enable",
                "status-btn",
                () => changeStatus(user.id, !user.active)
            ));
            actionCell.appendChild(makeButton(
                "Delete",
                "remove-btn",
                () => deleteUser(user.id, user.email)
            ));
        }

        row.appendChild(actionCell);
        usersTable.appendChild(row);
    });
}

async function loadUsers() {
    try {
        const users = await userApi("/admin/users");
        renderUsers(users);
    } catch (error) {
        handleError(error);
    }
}

async function changeStatus(id, active) {
    try {
        await userApi("/admin/users/" + id + "/status", "PATCH", { active: active });
        showMessage("usersMessage", active ? "User enabled." : "User disabled.", false);
        loadUsers();
    } catch (error) {
        handleError(error);
    }
}

async function deleteUser(id, email) {
    if (!confirm("Delete " + email + "? This cannot be undone.")) {
        return;
    }
    try {
        await userApi("/admin/users/" + id, "DELETE");
        showMessage("usersMessage", "User deleted.", false);
        loadUsers();
    } catch (error) {
        handleError(error);
    }
}

loadUsers();
