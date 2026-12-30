const STORAGE_KEY = "catatan-pengeluaran";
const expenseForm = document.querySelector("#expense-form");
const nameInput = document.querySelector("#expense-name");
const amountInput = document.querySelector("#expense-amount");
const expenseList = document.querySelector("#expense-list");
const emptyMessage = document.querySelector("#empty-message");
const totalAmount = document.querySelector("#total-amount");
const formMessage = document.querySelector("#form-message");

const rupiahFormatter = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
});
const dateFormatter = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short"
});

let expenses = [];
let storageReady = true;

function showMessage(message, isError = false) {
    formMessage.textContent = message;
    formMessage.classList.toggle("is-error", isError);
}

function readExpenses() {
    const savedData = localStorage.getItem(STORAGE_KEY);
    if (savedData === null) {
        return [];
    }

    const parsedData = JSON.parse(savedData);
    if (!Array.isArray(parsedData) || !parsedData.every((expense) => (
        expense
        && typeof expense.id === "string"
        && typeof expense.name === "string"
        && Number.isSafeInteger(expense.amount)
        && expense.amount > 0
        && typeof expense.createdAt === "string"
        && !Number.isNaN(Date.parse(expense.createdAt))
    ))) {
        throw new Error("Format data pengeluaran tidak sesuai.");
    }

    return parsedData;
}

function renderExpenses() {
    expenseList.replaceChildren();
    emptyMessage.hidden = expenses.length > 0;
    totalAmount.hidden = expenses.length === 0;

    let total = 0;
    expenses.forEach((expense) => {
        total += expense.amount;

        const item = document.createElement("li");
        item.className = "expense-item";

        const details = document.createElement("div");
        details.className = "expense-details";

        const name = document.createElement("div");
        name.className = "expense-name";
        name.textContent = expense.name;

        const date = document.createElement("div");
        date.className = "expense-date";
        date.textContent = dateFormatter.format(new Date(expense.createdAt));
        details.append(name, date);

        const actions = document.createElement("div");
        actions.className = "expense-actions";

        const price = document.createElement("span");
        price.className = "expense-price";
        price.textContent = rupiahFormatter.format(expense.amount);

        const deleteButton = document.createElement("button");
        deleteButton.className = "delete-button";
        deleteButton.type = "button";
        deleteButton.dataset.expenseId = expense.id;
        deleteButton.setAttribute("aria-label", `Hapus ${expense.name}`);
        deleteButton.innerHTML = '<i class="fa-solid fa-trash" aria-hidden="true"></i>';

        actions.append(price, deleteButton);
        item.append(details, actions);
        expenseList.append(item);
    });

    if (expenses.length > 0) {
        totalAmount.textContent = `Total: ${rupiahFormatter.format(total)}`;
    }
}

try {
    expenses = readExpenses();
    renderExpenses();
} catch (error) {
    storageReady = false;
    expenseForm.querySelector("button[type='submit']").disabled = true;
    showMessage("Data tersimpan tidak dapat dibaca. Penyimpanan dinonaktifkan agar data lama tidak tertimpa.", true);
    console.error("Gagal membaca data pengeluaran:", error);
}

expenseForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!storageReady) {
        return;
    }

    const name = nameInput.value.trim();
    const amount = amountInput.valueAsNumber;
    if (!name || !Number.isSafeInteger(amount) || amount <= 0) {
        showMessage("Masukkan nama dan nominal positif dalam angka bulat.", true);
        return;
    }

    const newExpense = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        name,
        amount,
        createdAt: new Date().toISOString()
    };
    const updatedExpenses = [newExpense, ...expenses];

    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedExpenses));
    } catch (error) {
        showMessage("Data gagal disimpan. Periksa ruang penyimpanan browser Anda.", true);
        console.error("Gagal menyimpan data pengeluaran:", error);
        return;
    }

    expenses = updatedExpenses;
    renderExpenses();
    expenseForm.reset();
    nameInput.focus();
    showMessage("Pengeluaran berhasil disimpan.");
});

expenseList.addEventListener("click", (event) => {
    const deleteButton = event.target.closest("button[data-expense-id]");
    if (!deleteButton || !storageReady) {
        return;
    }

    const updatedExpenses = expenses.filter((expense) => expense.id !== deleteButton.dataset.expenseId);
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedExpenses));
    } catch (error) {
        showMessage("Data gagal dihapus dari penyimpanan. Coba lagi.", true);
        console.error("Gagal memperbarui data pengeluaran:", error);
        return;
    }

    expenses = updatedExpenses;
    renderExpenses();
});