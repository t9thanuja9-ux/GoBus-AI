// Bus Management (Admin) - connected to the Bus Service REST API (Spring Boot, MySQL)
const API_URL = "http://localhost:8080/api/buses";
const ROUTES_API_URL = "http://localhost:8080/api/routes"; // Route Management service (read only)

const busForm = document.getElementById("busForm");
const busTable = document.getElementById("busTable");
const editIndex = document.getElementById("editIndex"); // holds the bus id while editing
const busMessage = document.getElementById("busMessage");

let buses = [];
let routes = [];

function routeLabel(route) {
    return `${route.routeId}: ${route.startPoint} - ${route.destination}`;
}

function routeNameById(id) {
    if (id === null || id === undefined) {
        return "-";
    }
    const route = routes.find(item => item.id === id);
    return route ? routeLabel(route) : "Route #" + id;
}

// Load routes from the Route Management service to fill the Route dropdown
async function loadRoutes() {
    const select = document.getElementById("routeId");
    try {
        const response = await fetch(ROUTES_API_URL);
        if (!response.ok) {
            throw new Error("Request failed");
        }
        routes = await response.json();
    } catch (error) {
        routes = [];
        showMessage("Routes could not be loaded. Start the Route Service (port 8082) to assign routes.", true);
    }

    select.innerHTML = '<option value="">No route assigned</option>';
    routes.forEach(route => {
        const option = document.createElement("option");
        option.value = route.id;
        option.textContent = routeLabel(route);
        select.appendChild(option);
    });
}

function showMessage(text, isError) {
    busMessage.textContent = text;
    busMessage.style.color = isError ? "#ff6b6b" : "#00e6a0";
}

async function readError(response) {
    try {
        const data = await response.json();
        if (data.details) {
            return Object.values(data.details).join(", ");
        }
        return data.message || "Request failed";
    } catch (e) {
        return "Request failed (" + response.status + ")";
    }
}

async function loadBuses() {
    try {
        const response = await fetch(API_URL);
        if (!response.ok) {
            throw new Error(await readError(response));
        }
        buses = await response.json();
        renderBuses();
    } catch (error) {
        buses = [];
        renderBuses();
        showMessage("Cannot load buses. Is the Bus Service running on port 8083?", true);
    }
}

function renderBuses() {
    busTable.innerHTML = "";

    if (buses.length === 0) {
        busTable.innerHTML = `
            <tr>
                <td colspan="7">No buses registered.</td>
            </tr>
        `;
        return;
    }

    buses.forEach(bus => {
        const row = document.createElement("tr");

        const values = [
            bus.busNumber,
            bus.busType,
            bus.totalCapacity,
            bus.status,
            bus.available ? "Available" : "Not Available",
            routeNameById(bus.routeId)
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        const actions = document.createElement("td");

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.className = "edit-btn";
        editButton.addEventListener("click", () => editBus(bus.id));

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-btn";
        deleteButton.addEventListener("click", () => deleteBus(bus.id));

        actions.append(editButton, deleteButton);
        row.appendChild(actions);
        busTable.appendChild(row);
    });
}

busForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const routeValue = document.getElementById("routeId").value;

    const bus = {
        busNumber: document.getElementById("busNumber").value.trim().toUpperCase(),
        busType: document.getElementById("busType").value,
        totalCapacity: Number(document.getElementById("totalCapacity").value),
        status: document.getElementById("busStatus").value,
        available: document.getElementById("busAvailable").value === "true",
        routeId: routeValue === "" ? null : Number(routeValue)
    };

    const id = editIndex.value;
    const isEdit = id !== "";

    try {
        const response = await fetch(isEdit ? `${API_URL}/${id}` : API_URL, {
            method: isEdit ? "PUT" : "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(bus)
        });

        if (!response.ok) {
            showMessage(await readError(response), true);
            return;
        }

        showMessage(isEdit ? "Bus updated successfully!" : "Bus added successfully!", false);
        busForm.reset();
        resetEdit();
        await loadBuses();
    } catch (error) {
        showMessage("Cannot reach the Bus Service. Please start it and try again.", true);
    }
});

function editBus(id) {
    const bus = buses.find(item => item.id === id);
    if (!bus) {
        return;
    }

    document.getElementById("busNumber").value = bus.busNumber;
    document.getElementById("busType").value = bus.busType;
    document.getElementById("totalCapacity").value = bus.totalCapacity;
    document.getElementById("busStatus").value = bus.status;
    document.getElementById("busAvailable").value = String(bus.available);
    document.getElementById("routeId").value = bus.routeId === null ? "" : String(bus.routeId);

    editIndex.value = bus.id;
    document.getElementById("formTitle").textContent = "Edit Bus";
    document.getElementById("saveBusBtn").textContent = "Update Bus";
    document.getElementById("cancelEdit").hidden = false;

    window.scrollTo({ top: 0, behavior: "smooth" });
}

async function deleteBus(id) {
    if (!confirm("Are you sure you want to delete this bus?")) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
        if (!response.ok) {
            showMessage(await readError(response), true);
            return;
        }
        showMessage("Bus deleted successfully!", false);
        await loadBuses();
    } catch (error) {
        showMessage("Cannot reach the Bus Service. Please start it and try again.", true);
    }
}

function resetEdit() {
    editIndex.value = "";
    document.getElementById("formTitle").textContent = "Add New Bus";
    document.getElementById("saveBusBtn").textContent = "Add Bus";
    document.getElementById("cancelEdit").hidden = true;
}

document.getElementById("cancelEdit").addEventListener("click", () => {
    busForm.reset();
    resetEdit();
});

async function init() {
    await loadRoutes();
    await loadBuses();
}

init();
