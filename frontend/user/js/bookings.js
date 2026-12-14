const BOOKING_API_URL = "http://localhost:8080/api/bookings";
const ROUTE_API_URL = "http://localhost:8080/api/routes";
const BUS_API_URL = "http://localhost:8080/api/buses?status=ACTIVE&available=true";

const bookingForm = document.getElementById("bookingForm");
const routeSelect = document.getElementById("routeSelect");
const busSelect = document.getElementById("busSelect");
const busNumberInput = document.getElementById("busNumber");
const travelDateInput = document.getElementById("travelDate");
const departureTimeInput = document.getElementById("departureTime");
const availableSeatsInput = document.getElementById("availableSeats");
const seatsInput = document.getElementById("seats");
const seatNumbersInput = document.getElementById("seatNumbers");
const unitFareInput = document.getElementById("unitFare");
const totalFareInput = document.getElementById("totalFare");
const bookingMessage = document.getElementById("bookingMessage");
const downloadTicketBtn = document.getElementById("dticket");
const confirmBookingBtn = document.getElementById("confirmBookingBtn");

let routesCache = [];
let busesCache = [];
let lastCreatedBooking = null;

function setMinDate() {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const dd = String(today.getDate()).padStart(2, "0");

    const minVal = `${yyyy}-${mm}-${dd}`;

    travelDateInput.min = minVal;

    if (!travelDateInput.value) {
        travelDateInput.value = minVal;
    }
}

function showStatusMessage(text, isError = false) {
    bookingMessage.textContent = text;
    bookingMessage.style.color = isError ? "#ff6b6b" : "#00e6a0";
}

function getSelectedRoute() {
    const id = Number(routeSelect.value);

    return routesCache.find(
        route => Number(route.id) === id
    ) || null;
}

function getSelectedBus() {
    const id = Number(busSelect.value);

    return busesCache.find(
        bus => Number(bus.id) === id
    ) || null;
}

function recalculateFare() {
    const route = getSelectedRoute();

    const unitFare = route
        ? Number(route.fare)
        : 1500;

    const seatCount = Math.max(
        Number(seatsInput.value) || 1,
        1
    );

    unitFareInput.value = unitFare.toFixed(2);

    totalFareInput.value =
        (unitFare * seatCount).toFixed(2);
}

// Update seat availability
async function refreshSeatAvailability() {
    const route = getSelectedRoute();
    const selectedBus = getSelectedBus();

    const busNumber = busNumberInput.value.trim();
    const travelDate = travelDateInput.value;

    if (!route || !selectedBus || !travelDate) {
        availableSeatsInput.value =
            selectedBus ? selectedBus.totalCapacity : 0;

        return;
    }

    try {
        const params = new URLSearchParams({
            routeId: route.id,
            busId: selectedBus.id,
            busNumber: busNumber,
            travelDate: travelDate
        });

        const response = await fetch(
            `${BOOKING_API_URL}/availability?${params.toString()}`
        );

        if (!response.ok) {
            throw new Error("Could not check seat availability.");
        }

        const data = await response.json();

        availableSeatsInput.value = data.availableSeats;

        seatsInput.max = Math.min(
            15,
            Math.max(Number(data.availableSeats), 1)
        );

    } catch (error) {
        availableSeatsInput.value =
            selectedBus.totalCapacity;

        console.error("Seat availability error:", error);
    }
}

// Populate buses according to selected route
function populateBusDropdown(routeId, selectedBusId = null) {

    busSelect.innerHTML =
        `<option value="">-- Select a bus --</option>`;

    const matchingBuses = routeId
        ? busesCache.filter(bus =>
            Number(bus.routeId) === Number(routeId)
        )
        : busesCache;

    matchingBuses.forEach(bus => {

        const option = document.createElement("option");

        option.value = bus.id;

        option.textContent =
            `${bus.busNumber} (${bus.busType} - ${bus.totalCapacity} seats)`;

        busSelect.appendChild(option);
    });

    if (selectedBusId !== null) {
        const exists = matchingBuses.some(
            bus => Number(bus.id) === Number(selectedBusId)
        );

        if (exists) {
            busSelect.value = String(selectedBusId);
        }
    }

    if (routeId && matchingBuses.length === 0) {
        showStatusMessage(
            "No active and available buses assigned to this route.",
            true
        );
    }
}

// Select a bus and automatically select its route
function selectBus(bus) {

    if (!bus) {
        return;
    }

    const matchingRoute = routesCache.find(
        route => Number(route.id) === Number(bus.routeId)
    );

    if (!matchingRoute) {
        showStatusMessage(
            "The selected bus has no valid assigned route.",
            true
        );

        return;
    }

    routeSelect.value = String(matchingRoute.id);

    populateBusDropdown(matchingRoute.id, bus.id);

    busNumberInput.value = bus.busNumber;

    availableSeatsInput.value = bus.totalCapacity;

    recalculateFare();

    refreshSeatAvailability();

    showStatusMessage(
        `Selected ${bus.busNumber}: ${matchingRoute.startPoint} to ${matchingRoute.destination}`
    );
}

// Load routes and buses
async function loadInitialData() {

    setMinDate();

    routeSelect.innerHTML =
        `<option value="">Loading routes...</option>`;

    busSelect.innerHTML =
        `<option value="">Loading buses...</option>`;

    try {

        const routeResponse = await fetch(ROUTE_API_URL);

        if (!routeResponse.ok) {
            throw new Error("Unable to load routes.");
        }

        routesCache = await routeResponse.json();

        routeSelect.innerHTML =
            `<option value="">-- Select a route --</option>`;

        routesCache.forEach(route => {

            const option = document.createElement("option");

            option.value = route.id;

            option.textContent =
                `${route.routeId}: ${route.startPoint} -> ${route.destination} (LKR ${route.fare})`;

            routeSelect.appendChild(option);
        });

    } catch (error) {

        routeSelect.innerHTML =
            `<option value="">Unable to load routes</option>`;

        showStatusMessage(
            "Could not connect to Route Service.",
            true
        );

        console.error(error);
    }

    try {

        const busResponse = await fetch(BUS_API_URL);

        if (!busResponse.ok) {
            throw new Error("Unable to load buses.");
        }

        busesCache = await busResponse.json();

        populateBusDropdown(null);

    } catch (error) {

        busesCache = [];

        populateBusDropdown(null);

        showStatusMessage(
            "Could not connect to Bus Service.",
            true
        );

        console.error(error);
    }

    recalculateFare();
}

// Route selection
routeSelect.addEventListener("change", () => {

    const route = getSelectedRoute();

    populateBusDropdown(route ? route.id : null);

    busNumberInput.value = "";

    if (route) {
        showStatusMessage(
            `Selected route: ${route.startPoint} to ${route.destination}`
        );
    }

    recalculateFare();

    refreshSeatAvailability();
});

// Bus selection
busSelect.addEventListener("change", () => {

    const bus = getSelectedBus();

    if (bus) {
        selectBus(bus);
    } else {
        busNumberInput.value = "";
    }
});

// Manual bus number entry
busNumberInput.addEventListener("change", () => {

    const enteredNumber =
        busNumberInput.value.trim().toUpperCase();

    const matchingBus = busesCache.find(
        bus => bus.busNumber.toUpperCase() === enteredNumber
    );

    if (matchingBus) {
        selectBus(matchingBus);
    } else {
        showStatusMessage(
            "Please select a valid available bus.",
            true
        );
    }
});

travelDateInput.addEventListener(
    "change",
    refreshSeatAvailability
);

seatsInput.addEventListener(
    "input",
    recalculateFare
);

// Create booking
bookingForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const route = getSelectedRoute();
    const selectedBus = getSelectedBus();

    if (!route) {
        showStatusMessage(
            "Please select a valid route.",
            true
        );

        return;
    }

    if (!selectedBus) {
        showStatusMessage(
            "Please select an available bus.",
            true
        );

        return;
    }

    if (Number(selectedBus.routeId) !== Number(route.id)) {
        showStatusMessage(
            "Selected bus does not belong to the selected route.",
            true
        );

        return;
    }

    if (Number(seatsInput.value) > Number(availableSeatsInput.value)) {
        showStatusMessage(
            "Not enough seats available.",
            true
        );

        return;
    }

    const payload = {
        routeId: route.id,
        busId: selectedBus.id,
        busNumber: selectedBus.busNumber,
        passengerName: document.getElementById("passengerName").value.trim(),
        passengerEmail: document.getElementById("email").value.trim(),
        passengerPhone: document.getElementById("phone").value.trim() || null,
        travelDate: travelDateInput.value,
        departureTime: departureTimeInput.value.trim() || "08:00 AM",
        seatCount: Number(seatsInput.value),
        seatNumbers: seatNumbersInput.value.trim() || null
    };

    confirmBookingBtn.disabled = true;

    confirmBookingBtn.textContent = "Booking...";

    try {

        const response = await fetch(BOOKING_API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (!response.ok) {

            const detailMessage = data.details
                ? Object.values(data.details).join(", ")
                : (data.message || "Booking failed.");

            throw new Error(detailMessage);
        }

        lastCreatedBooking = data;

        showStatusMessage(
            `Booking Confirmed! Reference: ${data.bookingReference} | Total Fare: LKR ${Number(data.totalFare).toFixed(2)}`
        );

        downloadTicketBtn.style.visibility = "visible";

        await refreshSeatAvailability();

    } catch (error) {

        showStatusMessage(error.message, true);

    } finally {

        confirmBookingBtn.disabled = false;

        confirmBookingBtn.textContent = "Confirm Booking";
    }
});

// Download ticket
downloadTicketBtn.addEventListener("click", () => {

    if (!lastCreatedBooking) {
        return;
    }

    const booking = lastCreatedBooking;

    const ticketText = [
        "==========================================",
        "          GOBUS-AI E-TICKET               ",
        "==========================================",
        `Booking Reference : ${booking.bookingReference}`,
        `Passenger Name    : ${booking.passengerName}`,
        `Passenger Email   : ${booking.passengerEmail}`,
        `Route             : ${booking.routeSummary} (${booking.routeCode || ""})`,
        `Bus Number        : ${booking.busNumber}`,
        `Travel Date       : ${booking.travelDate}`,
        `Departure Time    : ${booking.departureTime}`,
        `Seats Booked      : ${booking.seatCount} (${booking.seatNumbers})`,
        `Total Fare        : LKR ${Number(booking.totalFare).toFixed(2)}`,
        `Status            : ${booking.status}`,
        "=========================================="
    ].join("\n");

    const blob = new Blob(
        [ticketText],
        { type: "text/plain;charset=utf-8" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download =
        `${booking.bookingReference}.txt`;

    link.click();

    URL.revokeObjectURL(url);
});

// Start Booking Page
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
        loadInitialData();
    });
} else {
    loadInitialData();
}