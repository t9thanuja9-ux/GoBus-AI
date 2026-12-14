const BOOKING_API_URL = "http://localhost:8080/api/bookings";

const historyTable = document.getElementById("historyTable");
const emptyHistory = document.getElementById("emptyHistory");
const totalBookingsEl = document.getElementById("totalBookings");
const confirmedBookingsEl = document.getElementById("confirmedBookings");
const totalSeatsEl = document.getElementById("totalSeats");
const historyMessage = document.getElementById("historyMessage");

const filterEmailInput = document.getElementById("filterEmail");
const searchReferenceInput = document.getElementById("searchReference");
const filterBtn = document.getElementById("filterBtn");
const resetFilterBtn = document.getElementById("resetFilterBtn");

const editBookingPanel = document.getElementById("editBookingPanel");
const editBookingIdInput = document.getElementById("editBookingId");
const editRefLabel = document.getElementById("editRefLabel");
const editPassengerName = document.getElementById("editPassengerName");
const editPassengerEmail = document.getElementById("editPassengerEmail");
const editTravelDate = document.getElementById("editTravelDate");
const editSeatCount = document.getElementById("editSeatCount");
const editSeatNumbers = document.getElementById("editSeatNumbers");
const saveEditBtn = document.getElementById("saveEditBtn");
const cancelEditPanelBtn = document.getElementById("cancelEditPanelBtn");

let loadedBookings = [];

function showHistoryMessage(text, isError = false) {
    historyMessage.textContent = text;
    historyMessage.style.color = isError ? "#ff6b6b" : "#00e6a0";
}

function escapeHTML(val) {
    return String(val ?? "").replace(/[&<>"']/g, ch => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[ch]);
}

function updateStats(bookings) {
    const active = bookings.filter(b => b.status !== "CANCELLED");
    const confirmed = bookings.filter(b => b.status === "CONFIRMED");
    const seatsSum = active.reduce((sum, b) => sum + Number(b.seatCount || 0), 0);

    totalBookingsEl.textContent = bookings.length;
    confirmedBookingsEl.textContent = confirmed.length;
    totalSeatsEl.textContent = seatsSum;
}

function renderBookings(bookings) {
    loadedBookings = bookings;
    updateStats(bookings);

    if (bookings.length === 0) {
        historyTable.innerHTML = "";
        emptyHistory.style.display = "block";
        return;
    }

    emptyHistory.style.display = "none";
    historyTable.innerHTML = bookings.map(b => {
        const isEditable = b.status === "CONFIRMED" || b.status === "PENDING";
        const statusColor = b.status === "CANCELLED"
            ? "background:#4c1d24; color:#ff8080;"
            : "background:#123e34; color:#4dffc3;";

        const actionButtons = isEditable
            ? `
                <button type="button" class="btn" style="padding:6px 10px; font-size:12px;" data-action="edit" data-id="${b.id}">Edit</button>
                <button type="button" class="btn" style="padding:6px 10px; font-size:12px; background:#ef4444; color:#fff;" data-action="cancel" data-id="${b.id}">Cancel</button>
              `
            : `<span style="color:#94a3b8; font-size:12px;">No actions</span>`;

        return `
            <tr>
                <td><strong>${escapeHTML(b.bookingReference)}</strong></td>
                <td>${escapeHTML(b.passengerName)}<br><small style="color:#94a3b8;">${escapeHTML(b.passengerEmail)}</small></td>
                <td>${escapeHTML(b.routeSummary)}</td>
                <td>${escapeHTML(b.busNumber)}</td>
                <td>${escapeHTML(b.travelDate)}<br><small style="color:#94a3b8;">${escapeHTML(b.departureTime || "")}</small></td>
                <td>${escapeHTML(b.seatCount)} (${escapeHTML(b.seatNumbers || "")})</td>
                <td>LKR ${Number(b.totalFare || 0).toFixed(2)}</td>
                <td><span class="booking-status" style="${statusColor}">${escapeHTML(b.status)}</span></td>
                <td>${actionButtons}</td>
            </tr>
        `;
    }).join("");
}

async function loadBookings(email = "") {
    try {
        const url = email
            ? `${BOOKING_API_URL}?email=${encodeURIComponent(email)}`
            : BOOKING_API_URL;
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error("Failed to load booking history.");
        }
        const data = await response.json();
        renderBookings(Array.isArray(data) ? data : []);
    } catch (error) {
        historyTable.innerHTML = `
            <tr>
                <td colspan="9" style="color:#ff6b6b;">
                    Unable to load bookings. Ensure Booking Service is running on port 8084.
                </td>
            </tr>
        `;
    }
}

async function lookupByReference(reference) {
    try {
        const response = await fetch(`${BOOKING_API_URL}/reference/${encodeURIComponent(reference)}`);
        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.message || "Booking reference not found.");
        }
        renderBookings([data]);
        showHistoryMessage(`Showing booking ${data.bookingReference}`);
    } catch (error) {
        renderBookings([]);
        showHistoryMessage(error.message, true);
    }
}

function openEditPanel(bookingId) {
    const booking = loadedBookings.find(b => String(b.id) === String(bookingId));
    if (!booking) {
        return;
    }
    editBookingIdInput.value = booking.id;
    editRefLabel.textContent = booking.bookingReference;
    editPassengerName.value = booking.passengerName;
    editPassengerEmail.value = booking.passengerEmail;
    editTravelDate.value = booking.travelDate;
    editSeatCount.value = booking.seatCount;
    editSeatNumbers.value = booking.seatNumbers || "";

    editBookingPanel.style.display = "block";
    editBookingPanel.scrollIntoView({ behavior: "smooth", block: "center" });
}

saveEditBtn.addEventListener("click", async () => {
    const id = editBookingIdInput.value;
    const payload = {
        passengerName: editPassengerName.value.trim(),
        passengerEmail: editPassengerEmail.value.trim(),
        travelDate: editTravelDate.value,
        seatCount: Number(editSeatCount.value),
        seatNumbers: editSeatNumbers.value.trim()
    };

    try {
        const response = await fetch(`${BOOKING_API_URL}/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.message || "Unable to update booking.");
        }
        editBookingPanel.style.display = "none";
        showHistoryMessage(`Booking ${data.bookingReference} updated successfully.`);
        await loadBookings(filterEmailInput.value.trim());
    } catch (error) {
        showHistoryMessage(error.message, true);
    }
});

cancelEditPanelBtn.addEventListener("click", () => {
    editBookingPanel.style.display = "none";
});

historyTable.addEventListener("click", async (event) => {
    const btn = event.target.closest("button[data-action]");
    if (!btn) {
        return;
    }
    const id = btn.dataset.id;
    const action = btn.dataset.action;

    if (action === "edit") {
        openEditPanel(id);
    } else if (action === "cancel") {
        if (!window.confirm("Are you sure you want to cancel this booking?")) {
            return;
        }
        try {
            const response = await fetch(`${BOOKING_API_URL}/${id}/cancel`, {
                method: "PATCH"
            });
            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.message || "Unable to cancel booking.");
            }
            showHistoryMessage(`Booking ${data.bookingReference} has been cancelled.`);
            await loadBookings(filterEmailInput.value.trim());
        } catch (error) {
            showHistoryMessage(error.message, true);
        }
    }
});

filterBtn.addEventListener("click", () => {
    const ref = searchReferenceInput.value.trim();
    const email = filterEmailInput.value.trim();
    if (ref) {
        lookupByReference(ref);
    } else {
        showHistoryMessage("");
        loadBookings(email);
    }
});

resetFilterBtn.addEventListener("click", () => {
    filterEmailInput.value = "";
    searchReferenceInput.value = "";
    showHistoryMessage("");
    loadBookings();
});

document.addEventListener("DOMContentLoaded", () => loadBookings());
