// User bus display - loads active, available buses from the Bus Service REST API
const BUS_API_URL = "http://localhost:8083/api/buses?status=ACTIVE&available=true";
const ROUTES_API_URL = "http://localhost:8082/api/routes"; // Route Management service (read only)

const busList = document.getElementById("busList");

function routeText(routeId, routes) {
    if (routeId === null || routeId === undefined) {
        return "Route: Not assigned yet";
    }
    const route = routes.find(item => item.id === routeId);
    return route ? `Route: ${route.startPoint} - ${route.destination}` : "Route: Not available";
}

async function loadRoutes() {
    try {
        const response = await fetch(ROUTES_API_URL);
        return response.ok ? await response.json() : [];
    } catch (error) {
        return [];
    }
}

function createCard(bus, routes) {
    const card = document.createElement("div");
    card.className = "card";

    const title = document.createElement("h3");
    title.textContent = bus.busNumber;
    card.appendChild(title);

    const lines = [
        `Type: ${bus.busType}`,
        routeText(bus.routeId, routes),
        `Seats: ${bus.totalCapacity}`
    ];

    lines.forEach(text => {
        const p = document.createElement("p");
        p.textContent = text;
        card.appendChild(p);
    });

    const link = document.createElement("a");
    link.href = "bookings.html";
    link.className = "btn";
    link.textContent = "Book Now";
    card.appendChild(link);

    return card;
}

async function loadBuses() {
    try {
        const response = await fetch(BUS_API_URL);
        if (!response.ok) {
            throw new Error("Request failed");
        }
        const buses = await response.json();
        const routes = await loadRoutes();

        busList.innerHTML = "";
        if (buses.length === 0) {
            busList.innerHTML = "<p>No buses are available right now.</p>";
            return;
        }
        buses.forEach(bus => busList.appendChild(createCard(bus, routes)));
    } catch (error) {
        busList.innerHTML = "<p>Unable to load buses. Please try again later.</p>";
    }
}

loadBuses();
