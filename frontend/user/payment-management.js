
// GoBus-AI Payment Management
// Connects to the Spring Boot Payment Service

const API_URL = "http://localhost:8083/api/payments";

// HTML elements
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

// Application state
let payments = [];
let editingPaymentId = null;


// Display messages
function showMessage(message, type = "info") {
    formMessage.textContent = message;
    formMessage.className = `payment-message ${type}`;
}


// Format currency
function formatCurrency(amount) {
    return "LKR " + Number(amount || 0).toLocaleString("en-LK", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}


// Safely display text inside HTML
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}


// Get payment date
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


// Load all payments from backend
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
                    Could not load payments. Check whether Payment Service
                    is running on port 8083.
                </td>
            </tr>
        `;

        payments = [];
        updateSummary();
    }
}


// Update payment summary cards
function updateSummary() {
    const completedPayments = payments.filter(
        payment => payment.paymentStatus === "Completed"
    );

    const pendingPayments = payments.filter(
        payment => payment.paymentStatus === "Pending"
    );

    const totalAmount = payments.reduce(
        (total, payment) => total + Number(payment.amount || 0),
        0
    );

    totalPaymentsElement.textContent = payments.length;
    completedPaymentsElement.textContent = completedPayments.length;
    pendingPaymentsElement.textContent = pendingPayments.length;
    totalAmountElement.textContent = formatCurrency(totalAmount);
    recordCountElement.textContent =
        `${payments.length} ${payments.length === 1 ? "record" : "records"}`;
}


// Display payment records
function displayPayments() {
    const searchValue = searchPaymentInput.value.trim().toLowerCase();
    const selectedStatus = statusFilter.value;

    const filteredPayments = payments.filter(payment => {
        const paymentId = String(payment.id ?? "").toLowerCase();
        const bookingId = String(payment.bookingId ?? "").toLowerCase();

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

    paymentTableBody.innerHTML = filteredPayments.map(payment => {
        const status = String(payment.paymentStatus || "");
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
                <td>${escapeHTML(formatDate(payment.paymentDate))}</td>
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


// Clear form and exit edit mode
function resetForm() {
    paymentForm.reset();
    editingPaymentId = null;

    formTitle.textContent = "Add New Payment";
    submitPaymentBtn.textContent = "Save Payment";

    showMessage("");
}


// Add or update payment
paymentForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const paymentData = {
        bookingId: Number(bookingIdInput.value),
        amount: Number(amountInput.value),
        paymentMethod: paymentMethodInput.value,
        paymentStatus: paymentStatusInput.value
    };

    if (
        !paymentData.bookingId ||
        paymentData.bookingId < 1 ||
        !Number.isFinite(paymentData.amount) ||
        paymentData.amount <= 0 ||
        !paymentData.paymentMethod ||
        !paymentData.paymentStatus
    ) {
        showMessage("Please enter valid payment details.", "error");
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
            throw new Error(errorText || "Payment operation failed.");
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
        showMessage(error.message || "Unable to save payment.", "error");

    } finally {
        submitPaymentBtn.disabled = false;

        if (editingPaymentId !== null) {
            submitPaymentBtn.textContent = "Update Payment";
        } else {
            submitPaymentBtn.textContent = "Save Payment";
        }
    }
});


// Edit payment
function editPayment(paymentId) {
    const payment = payments.find(
        item => String(item.id) === String(paymentId)
    );

    if (!payment) {
        showMessage("Payment record not found.", "error");
        return;
    }

    editingPaymentId = payment.id;

    bookingIdInput.value = payment.bookingId;
    amountInput.value = payment.amount;
    paymentMethodInput.value = payment.paymentMethod;
    paymentStatusInput.value = payment.paymentStatus;

    formTitle.textContent = `Update Payment #${payment.id}`;
    submitPaymentBtn.textContent = "Update Payment";

    showMessage(`Editing payment #${payment.id}.`, "info");

    paymentForm.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}


// Delete payment
async function deletePayment(paymentId) {
    const confirmed = window.confirm(
        `Are you sure you want to delete payment #${paymentId}?`
    );

    if (!confirmed) {
        return;
    }

    try {
        const response = await fetch(`${API_URL}/${paymentId}`, {
            method: "DELETE"
        });

        if (!response.ok) {
            throw new Error("Unable to delete payment.");
        }

        resetForm();
        showMessage(
            `Payment #${paymentId} deleted successfully.`,
            "success"
        );

        await loadPayments();

    } catch (error) {
        console.error("Delete payment error:", error);
        showMessage(error.message, "error");
    }
}


// Handle Edit and Delete buttons
paymentTableBody.addEventListener("click", function(event) {
    const button = event.target.closest("button[data-action]");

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


// Search payments
searchPaymentInput.addEventListener("input", displayPayments);


// Filter by payment status
statusFilter.addEventListener("change", displayPayments);


// Refresh payment records
refreshBtn.addEventListener("click", loadPayments);


// Cancel editing
cancelEditBtn.addEventListener("click", function() {
    resetForm();
});


// Load records when page opens
document.addEventListener("DOMContentLoaded", loadPayments);
