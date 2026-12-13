const API_URL = "http://localhost:8080/api/routes";

const routeTable = document.getElementById("routeTable");

// Load routes from Spring Boot API
async function loadRoutes() {

    try {

        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Unable to load routes");
        }

        const routes = await response.json();

        routeTable.innerHTML = "";

        if (routes.length === 0) {

            routeTable.innerHTML = `
                <tr>
                    <td colspan="6">No routes available.</td>
                </tr>
            `;

            return;
        }

        routes.forEach(route => {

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

            routeTable.appendChild(row);

        });

    } catch (error) {

        routeTable.innerHTML = `
            <tr>
                <td colspan="6">
                    Unable to load routes. Please try again later.
                </td>
            </tr>
        `;

        console.error("Route loading error:", error);

    }

}

// Load routes when page opens
loadRoutes();

// Search routes by starting point and destination
async function searchRoutes() {

    const startPoint = document.getElementById("searchStart").value.trim();

    const destination = document.getElementById("searchDestination").value.trim();

    if (!startPoint || !destination) {
        alert("Please enter both starting point and destination.");
        return;
    }

    try {

        const params = new URLSearchParams({
            startPoint: startPoint,
            destination: destination
        });

        const response = await fetch(`${API_URL}/search?${params}`);

        if (!response.ok) {
            throw new Error("Unable to search routes.");
        }

        const routes = await response.json();

        routeTable.innerHTML = "";

        if (routes.length === 0) {

            routeTable.innerHTML = `
                <tr>
                    <td colspan="6">No matching routes found.</td>
                </tr>
            `;

            return;
        }

        routes.forEach(route => {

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

            routeTable.appendChild(row);

        });

    } catch (error) {

        console.error("Search error:", error);

        alert(error.message);

    }
}