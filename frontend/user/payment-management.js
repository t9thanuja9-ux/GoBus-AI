// ==========================================
// GOBUS-AI PAYMENT MANAGEMENT
// ==========================================

// API URLs
const API_URL = "http://localhost:8080/api/payments";
const BOOKING_API_URL = "http://localhost:8080/api/bookings";

// HTML Elements
const paymentForm = document.getElementById("paymentForm");

const bookingIdInput = document.getElementById("bookingId");
const amountInput = document.getElementById("amount");
const paymentMethodInput = document.getElementById("paymentMethod");
const paymentStatusInput = document.getElementById("paymentStatus");

const formTitle = document.getElementById("formTitle");
const submitPaymentBtn = document.getElementById("submitPaymentBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const formMessage = document.getElementById("formMessage");

const paymentTableBody = document.getElementById("paymentTableBody");

const searchPaymentInput = document.getElementById("searchPayment");
const statusFilter = document.getElementById("statusFilter");

const totalPaymentsElement = document.getElementById("totalPayments");
const completedPaymentsElement = document.getElementById("completedPayments");
const pendingPaymentsElement = document.getElementById("pendingPayments");
const totalAmountElement = document.getElementById("totalAmount");
const recordCountElement = document.getElementById("recordCount");

const refreshBtn = document.getElementById("refreshBtn");

// Application State
let payments = [];
let bookings = [];
let editingPaymentId = null;


// ==========================================
// DISPLAY MESSAGE
// ==========================================

function showMessage(message, type = "info") {

    formMessage.textContent = message;

    formMessage.className = `payment-message ${type}`;
}


// ==========================================
// FORMAT CURRENCY
// ==========================================

function formatCurrency(amount) {

    return "LKR " + Number(amount || 0).toLocaleString("en-LK", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}


// ==========================================
// ESCAPE HTML
// ==========================================

function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => ({

        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"

    })[character]);
}


// ==========================================
// FORMAT DATE
// ==========================================

function formatDate(dateValue) {

    if (!dateValue) {
        return "—";
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return date.toLocaleDateString();
}


// ==========================================
// LOAD BOOKINGS
// ==========================================

async function loadBookings() {

    bookingIdInput.innerHTML =
        `<option value="">Loading bookings...</option>`;

    try {

        const response = await fetch(BOOKING_API_URL);

        if (!response.ok) {
            throw new Error("Unable to load bookings.");
        }

        const result = await response.json();

        // Support array or common wrapped responses
        bookings = Array.isArray(result)
            ? result
            : (result.data || result.bookings || []);

        bookingIdInput.innerHTML =
            `<option value="">Select a Booking</option>`;

        bookings.forEach(booking => {

            const option = document.createElement("option");

            option.value = booking.id;

            const fare = Number(
                booking.totalFare ?? booking.amount ?? booking.fare ?? 0
            );

            const reference =
                booking.bookingReference
                    ? ` - ${booking.bookingReference}`
                    : "";

            option.textContent =
                `Booking #${booking.id}${reference} - ${formatCurrency(fare)}`;

            option.dataset.amount = fare;

            bookingIdInput.appendChild(option);

        });

        if (bookings.length === 0) {

            bookingIdInput.innerHTML =
                `<option value="">No bookings available</option>`;
        }

    } catch (error) {

        console.error("Load bookings error:", error);

        bookingIdInput.innerHTML =
            `<option value="">Unable to load bookings</option>`;

        showMessage(
            "Could not load bookings. Please check Booking Service.",
            "error"
        );
    }
}


// ==========================================
// AUTO-FILL AMOUNT
// ==========================================

bookingIdInput.addEventListener("change", function () {

    const selectedOption = this.options[this.selectedIndex];

    if (selectedOption && selectedOption.dataset.amount) {

        amountInput.value = Number(
            selectedOption.dataset.amount
        ).toFixed(2);

    } else {

        amountInput.value = "";
    }
});


// ==========================================
// LOAD PAYMENT RECORDS
// ==========================================

async function loadPayments() {

    paymentTableBody.innerHTML = `
        <tr>
            <td colspan="7" class="table-state">
                Loading payment records...
            </td>
        </tr>
    `;

    try {

        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error("Unable to retrieve payment records.");
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error("Unexpected payment data received.");
        }

        payments = data;

        updateSummary();

        displayPayments();

    } catch (error) {

        console.error("Load payments error:", error);

        paymentTableBody.innerHTML = `
            <tr>
                <td colspan="7" class="table-state error-text">
                    Could not load payment records.
                    Check whether Payment Service is running.
                </td>
            </tr>
        `;

        payments = [];

        updateSummary();
    }
}


// ==========================================
// UPDATE DASHBOARD SUMMARY
// ==========================================

function updateSummary() {

    const completedPayments = payments.filter(
        payment =>
            String(payment.paymentStatus).toLowerCase() === "completed"
    );

    const pendingPayments = payments.filter(
        payment =>
            String(payment.paymentStatus).toLowerCase() === "pending"
    );

    const totalAmount = payments.reduce(
        (total, payment) =>
            total + Number(payment.amount || 0),
        0
    );

    totalPaymentsElement.textContent = payments.length;

    completedPaymentsElement.textContent =
        completedPayments.length;

    pendingPaymentsElement.textContent =
        pendingPayments.length;

    totalAmountElement.textContent =
        formatCurrency(totalAmount);

    recordCountElement.textContent =
        `${payments.length} ${
            payments.length === 1 ? "record" : "records"
        }`;
}


// ==========================================
// DISPLAY PAYMENT RECORDS
// ==========================================

function displayPayments() {

    const searchValue =
        searchPaymentInput.value.trim().toLowerCase();

    const selectedStatus = statusFilter.value;

    const filteredPayments = payments.filter(payment => {

        const paymentId =
            String(payment.id ?? "").toLowerCase();

        const bookingId =
            String(payment.bookingId ?? "").toLowerCase();

        const matchesSearch =
            paymentId.includes(searchValue) ||
            bookingId.includes(searchValue);

        const matchesStatus =
            !selectedStatus ||
            payment.paymentStatus === selectedStatus;

        return matchesSearch && matchesStatus;
    });

    if (filteredPayments.length === 0) {

        paymentTableBody.innerHTML = `
            <tr>
                <td colspan="7" class="table-state">
                    No payment records found.
                </td>
            </tr>
        `;

        return;
    }

    paymentTableBody.innerHTML =
        filteredPayments.map(payment => {

            const status =
                String(payment.paymentStatus || "");

            const statusClass = status.toLowerCase();

            return `
                <tr>

                    <td>${escapeHTML(payment.id)}</td>

                    <td>${escapeHTML(payment.bookingId)}</td>

                    <td>${formatCurrency(payment.amount)}</td>

                    <td>${escapeHTML(payment.paymentMethod)}</td>

                    <td>
                        <span class="status-badge status-${escapeHTML(statusClass)}">
                            ${escapeHTML(status)}
                        </span>
                    </td>

                    <td>
                        ${escapeHTML(formatDate(payment.paymentDate))}
                    </td>

                    <td class="action-cell">

                        <button
                            type="button"
                            class="action-btn edit-btn"
                            data-action="edit"
                            data-id="${escapeHTML(payment.id)}">
                            Edit
                        </button>

                        <button
                            type="button"
                            class="action-btn delete-btn"
                            data-action="delete"
                            data-id="${escapeHTML(payment.id)}">
                            Delete
                        </button>

                    </td>

                </tr>
            `;

        }).join("");
}


// ==========================================
// RESET PAYMENT FORM
// ==========================================

function resetForm() {

    paymentForm.reset();

    editingPaymentId = null;

    formTitle.textContent = "Add New Payment";

    submitPaymentBtn.textContent = "Save Payment";

    showMessage("");
}


// ==========================================
// ADD / UPDATE PAYMENT
// ==========================================

paymentForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const paymentData = {

        bookingId: Number(bookingIdInput.value),

        amount: Number(amountInput.value),

        paymentMethod: paymentMethodInput.value,

        paymentStatus: paymentStatusInput.value

    };

    // Validate payment details

    if (
        !paymentData.bookingId ||
        paymentData.bookingId < 1 ||
        !Number.isFinite(paymentData.amount) ||
        paymentData.amount <= 0 ||
        !paymentData.paymentMethod ||
        !paymentData.paymentStatus
    ) {

        showMessage(
            "Please enter valid payment details.",
            "error"
        );

        return;
    }

    // Check whether booking exists

    const bookingExists = bookings.some(
        booking =>
            Number(booking.id) === paymentData.bookingId
    );

    if (!bookingExists) {

        showMessage(
            "Please select a valid booking.",
            "error"
        );

        return;
    }

    const isEditing = editingPaymentId !== null;

    const requestURL = isEditing
        ? `${API_URL}/${editingPaymentId}`
        : API_URL;

    const requestMethod = isEditing ? "PUT" : "POST";

    submitPaymentBtn.disabled = true;

    submitPaymentBtn.textContent = "Saving...";

    try {

        const response = await fetch(requestURL, {

            method: requestMethod,

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(paymentData)

        });

        if (!response.ok) {

            const errorText = await response.text();

            throw new Error(
                errorText || "Payment operation failed."
            );
        }

        resetForm();

        showMessage(

            isEditing
                ? "Payment updated successfully."
                : "Payment added successfully.",

            "success"

        );

        await loadPayments();

    } catch (error) {

        console.error("Save payment error:", error);

        showMessage(
            error.message || "Unable to save payment.",
            "error"
        );

    } finally {

        submitPaymentBtn.disabled = false;

        submitPaymentBtn.textContent =
            editingPaymentId !== null
                ? "Update Payment"
                : "Save Payment";
    }
});


// ==========================================
// EDIT PAYMENT
// ==========================================

function editPayment(paymentId) {

    const payment = payments.find(
        item => String(item.id) === String(paymentId)
    );

    if (!payment) {

        showMessage(
            "Payment record not found.",
            "error"
        );

        return;
    }

    editingPaymentId = payment.id;

    bookingIdInput.value = payment.bookingId;

    amountInput.value = payment.amount;

    paymentMethodInput.value = payment.paymentMethod;

    paymentStatusInput.value = payment.paymentStatus;

    formTitle.textContent =
        `Update Payment #${payment.id}`;

    submitPaymentBtn.textContent = "Update Payment";

    showMessage(
        `Editing payment #${payment.id}.`,
        "info"
    );

    paymentForm.scrollIntoView({

        behavior: "smooth",

        block: "center"

    });
}


// ==========================================
// DELETE PAYMENT
// ==========================================

async function deletePayment(paymentId) {

    const confirmed = window.confirm(
        `Are you sure you want to delete payment #${paymentId}?`
    );

    if (!confirmed) {
        return;
    }

    try {

        const response = await fetch(
            `${API_URL}/${paymentId}`,
            {
                method: "DELETE"
            }
        );

        if (!response.ok) {

            throw new Error(
                "Unable to delete payment."
            );
        }

        resetForm();

        showMessage(
            `Payment #${paymentId} deleted successfully.`,
            "success"
        );

        await loadPayments();

    } catch (error) {

        console.error("Delete payment error:", error);

        showMessage(
            error.message,
            "error"
        );
    }
}


// ==========================================
// EDIT AND DELETE BUTTONS
// ==========================================

paymentTableBody.addEventListener("click", function(event) {

    const button =
        event.target.closest("button[data-action]");

    if (!button) {
        return;
    }

    const paymentId = button.dataset.id;

    const action = button.dataset.action;

    if (action === "edit") {

        editPayment(paymentId);
    }

    if (action === "delete") {

        deletePayment(paymentId);
    }
});


// ==========================================
// SEARCH PAYMENTS
// ==========================================

searchPaymentInput.addEventListener(
    "input",
    displayPayments
);


// ==========================================
// FILTER PAYMENTS
// ==========================================

statusFilter.addEventListener(
    "change",
    displayPayments
);


// ==========================================
// REFRESH RECORDS
// ==========================================

refreshBtn.addEventListener(
    "click",
    loadPayments
);


// ==========================================
// CANCEL EDITING
// ==========================================

cancelEditBtn.addEventListener("click", function() {

    resetForm();

});


// ==========================================
// INITIALIZE PAYMENT MANAGEMENT
// ==========================================

async function initializePaymentManagement() {

    await loadBookings();

    await loadPayments();
}

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initializePaymentManagement
    );

} else {

    initializePaymentManagement();
}