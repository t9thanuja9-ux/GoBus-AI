const BOOKING_API_URL = "http://localhost:8084/api/bookings";
const ROUTE_API_URL = "http://localhost:8082/api/routes";
const BUS_API_URL = "http://localhost:8083/api/buses?status=ACTIVE&available=true";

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
    return routesCache.find(r => r.id === id) || null;
}

function getSelectedBus() {
    const id = Number(busSelect.value);
    return busesCache.find(b => b.id === id) || null;
}

function recalculateFare() {
    const route = getSelectedRoute();
    const unitFare = route && route.fare ? Number(route.fare) : 1500;
    const seatCount = Math.max(Number(seatsInput.value) || 1, 1);
    const total = unitFare * seatCount;

    unitFareInput.value = unitFare.toFixed(2);
    totalFareInput.value = total.toFixed(2);
}

async function refreshSeatAvailability() {
    const route = getSelectedRoute();
    const busNumber = busNumberInput.value.trim();
    const travelDate = travelDateInput.value;
    const selectedBus = getSelectedBus();

    if (!route || !busNumber || !travelDate) {
        availableSeatsInput.value = selectedBus ? selectedBus.totalCapacity : 45;
        return;
    }

    try {
        const params = new URLSearchParams({
            routeId: route.id,
            busNumber: busNumber,
            travelDate: travelDate
        });
        if (selectedBus) {
            params.append("busId", selectedBus.id);
        }

        const res = await fetch(`${BOOKING_API_URL}/availability?${params.toString()}`);
        if (res.ok) {
            const data = await res.json();
            availableSeatsInput.value = data.availableSeats;
            seatsInput.max = Math.min(15, Math.max(data.availableSeats, 1));
        }
    } catch (err) {
        availableSeatsInput.value = selectedBus ? selectedBus.totalCapacity : 45;
    }
}

function populateBusDropdown(routeId) {
    busSelect.innerHTML = `<option value="">-- Select available bus (or type bus number below) --</option>`;

    const matchingBuses = routeId
        ? busesCache.filter(b => b.routeId === routeId || b.routeId === null || b.routeId === undefined)
        : busesCache;

    matchingBuses.forEach(bus => {
        const opt = document.createElement("option");
        opt.value = bus.id;
        opt.textContent = `${bus.busNumber} (${bus.busType} - ${bus.totalCapacity} seats)`;
        busSelect.appendChild(opt);
    });
}

async function loadInitialData() {
    setMinDate();

    try {
        const routeRes = await fetch(ROUTE_API_URL);
        if (!routeRes.ok) {
            throw new Error("Route service returned status " + routeRes.status);
        }
        routesCache = await routeRes.json();

        routeSelect.innerHTML = `<option value="">-- Select a route --</option>`;
        routesCache.forEach(route => {
            const opt = document.createElement("option");
            opt.value = route.id;
            opt.textContent = `${route.routeId}: ${route.startPoint} -> ${route.destination} (LKR ${route.fare})`;
            routeSelect.appendChild(opt);
        });
    } catch (error) {
        routeSelect.innerHTML = `<option value="">Unable to load routes (check port 8082)</option>`;
        showStatusMessage("Could not connect to Route Service on port 8082.", true);
    }

    try {
        const busRes = await fetch(BUS_API_URL);
        if (busRes.ok) {
            busesCache = await busRes.json();
            populateBusDropdown(null);
        }
    } catch (error) {
        // Bus service may be offline; manual busNumber input remains enabled
        populateBusDropdown(null);
    }

    recalculateFare();
}

routeSelect.addEventListener("change", () => {
    const route = getSelectedRoute();
    populateBusDropdown(route ? route.id : null);
    recalculateFare();
    refreshSeatAvailability();
});

busSelect.addEventListener("change", () => {
    const bus = getSelectedBus();
    if (bus) {
        busNumberInput.value = bus.busNumber;
        availableSeatsInput.value = bus.totalCapacity;
    }
    refreshSeatAvailability();
});

busNumberInput.addEventListener("blur", refreshSeatAvailability);
travelDateInput.addEventListener("change", refreshSeatAvailability);
seatsInput.addEventListener("input", recalculateFare);

bookingForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const route = getSelectedRoute();
    if (!route) {
        showStatusMessage("Please select a valid route.", true);
        return;
    }

    const selectedBus = getSelectedBus();
    const payload = {
        routeId: route.id,
        busId: selectedBus ? selectedBus.id : null,
        busNumber: busNumberInput.value.trim(),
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
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (!response.ok) {
            const detailMsg = data.details
                ? Object.values(data.details).join(", ")
                : (data.message || "Booking failed.");
            throw new Error(detailMsg);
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

downloadTicketBtn.addEventListener("click", () => {
    if (!lastCreatedBooking) {
        return;
    }
    const b = lastCreatedBooking;
    const ticketText = [
        "==========================================",
        "          GOBUS-AI E-TICKET               ",
        "==========================================",
        `Booking Reference : ${b.bookingReference}`,
        `Passenger Name    : ${b.passengerName}`,
        `Passenger Email   : ${b.passengerEmail}`,
        `Route             : ${b.routeSummary} (${b.routeCode || ""})`,
        `Bus Number        : ${b.busNumber}`,
        `Travel Date       : ${b.travelDate}`,
        `Departure Time    : ${b.departureTime}`,
        `Seats Booked      : ${b.seatCount} (${b.seatNumbers})`,
        `Total Fare        : LKR ${Number(b.totalFare).toFixed(2)}`,
        `Status            : ${b.status}`,
        "=========================================="
    ].join("\n");

    const blob = new Blob([ticketText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${b.bookingReference}.txt`;
    link.click();
    URL.revokeObjectURL(url);
});

document.addEventListener("DOMContentLoaded", loadInitialData);
