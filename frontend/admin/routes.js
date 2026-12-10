// Route Management API URL
const API_URL = "http://localhost:8082/api/routes";

// HTML Elements
const routeForm = document.getElementById("routeForm");
const routeTable = document.getElementById("routeTable");
const editIndex = document.getElementById("editIndex");
const saveRouteBtn = document.getElementById("saveRouteBtn");
const cancelEditBtn = document.getElementById("cancelEdit");
const formTitle = document.getElementById("formTitle");
const routeMessage = document.getElementById("routeMessage");

// Store database ID of route being edited
let editingRouteId = null;


// Display messages
function showMessage(message) {
    routeMessage.textContent = message;
}


// Handle API errors
async function handleResponse(response) {

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {

        const message = Object.values(data).join(", ");

        throw new Error(message || "Something went wrong!");
    }

    return data;
}


// Get all routes from database
async function getRoutes() {

    const response = await fetch(API_URL);

    return await handleResponse(response);
}


// Display routes in table
async function renderRoutes() {

    try {

        const routes = await getRoutes();

        routeTable.innerHTML = "";

        if (routes.length === 0) {

            routeTable.innerHTML = `
                <tr>
                    <td colspan="7">No routes added yet.</td>
                </tr>
            `;

            return;
        }

        routes.forEach((route) => {

            const row = document.createElement("tr");

            const values = [
                route.routeId,
                route.startPoint,
                route.destination,
                route.distance + " km",
                route.duration,
                "Rs. " + route.fare
            ];

            values.forEach(value => {

                const cell = document.createElement("td");

                cell.textContent = value;

                row.appendChild(cell);

            });

            const actionCell = document.createElement("td");

            // Edit Button
            const editButton = document.createElement("button");

            editButton.textContent = "Edit";

            editButton.className = "edit-btn";

            editButton.addEventListener("click", () => editRoute(route));

            // Delete Button
            const deleteButton = document.createElement("button");

            deleteButton.textContent = "Delete";

            deleteButton.className = "delete-btn";

            deleteButton.addEventListener("click", () => deleteRoute(route.id));

            actionCell.append(editButton, deleteButton);

            row.appendChild(actionCell);

            routeTable.appendChild(row);

        });

    } catch (error) {

        showMessage("Error loading routes: " + error.message);

    }
}


// Add or Update Route
routeForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const route = {

        routeId: document.getElementById("routeId").value.trim().toUpperCase(),

        startPoint: document.getElementById("startPoint").value.trim(),

        destination: document.getElementById("destination").value.trim(),

        distance: Number(document.getElementById("distance").value),

        duration: document.getElementById("duration").value.trim(),

        fare: Number(document.getElementById("fare").value)

    };


    if (route.startPoint.toLowerCase() === route.destination.toLowerCase()) {

        showMessage("Starting point and destination cannot be the same.");

        return;
    }


    try {

        let response;

        if (editingRouteId === null) {

            // Add new route
            response = await fetch(API_URL, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(route)

            });

        } else {

            // Update existing route
            response = await fetch(`${API_URL}/${editingRouteId}`, {

                method: "PUT",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(route)

            });

        }


        await handleResponse(response);

        if (editingRouteId === null) {

            showMessage("Route added successfully!");

        } else {

            showMessage("Route updated successfully!");

        }

        resetForm();

        await renderRoutes();


    } catch (error) {

        showMessage(error.message);

    }

});


// Edit Route
function editRoute(route) {

    document.getElementById("routeId").value = route.routeId;

    document.getElementById("startPoint").value = route.startPoint;

    document.getElementById("destination").value = route.destination;

    document.getElementById("distance").value = route.distance;

    document.getElementById("duration").value = route.duration;

    document.getElementById("fare").value = route.fare;


    editingRouteId = route.id;

    editIndex.value = route.id;

    saveRouteBtn.textContent = "Update Route";

    formTitle.textContent = "Edit Route";


    window.scrollTo({

        top: 0,

        behavior: "smooth"

    });

}


// Delete Route
async function deleteRoute(id) {

    if (!confirm("Are you sure you want to delete this route?")) {

        return;

    }

    try {

        const response = await fetch(`${API_URL}/${id}`, {

            method: "DELETE"

        });

        await handleResponse(response);

        showMessage("Route deleted successfully!");

        resetForm();

        await renderRoutes();


    } catch (error) {

        showMessage(error.message);

    }

}


// Reset Form
function resetForm() {

    routeForm.reset();

    editIndex.value = -1;

    editingRouteId = null;

    saveRouteBtn.textContent = "Add Route";

    formTitle.textContent = "Add New Route";

}


// Cancel Edit
cancelEditBtn.addEventListener("click", resetForm);


// Load routes when page opens
renderRoutes();