import { loadExpenses, saveExpenses, deleteExpense } from './storage.js';
import { updateSummaryCard } from './ui.js';

const expenseForm = document.getElementById('expense-form');
const expenseList = document.getElementById('expense-items');

const expenseNameInput = document.getElementById('expense-name');
const amountInput = document.getElementById('amount');
const amountTypeInput = document.getElementById('amount-type');
const categoryInput = document.getElementById('category');
const dateInput = document.getElementById('date');
const themeToggle = document.getElementById('theme-toggle');
const expenseModal = document.getElementById('expense-modal');
const openExpenseModalButton = document.getElementById('open-expense-modal');
const closeExpenseModalButton = document.getElementById('close-expense-modal');
const amountFormatHint = document.getElementById('amount-format-hint');
const toast = document.getElementById('toast');
const dashboardLink = document.getElementById('dashboard-link');
const transactionsLink = document.getElementById('transactions-link');
const dashboardSection = document.getElementById('dashboard');
const transactionsSection = document.getElementById('expense-list');

let incomeExpenseChart = null;
let categoryChart = null;

function getThemeColors() {
    const isDark = document.documentElement.dataset.theme === 'dark';
    return {
        text: isDark ? '#cbd5e1' : '#667085',
        grid: isDark ? 'rgba(148, 163, 184, 0.16)' : 'rgba(148, 163, 184, 0.22)',
        income: isDark ? '#34d399' : '#2563eb',
        expense: isDark ? '#fb923c' : '#f97316'
    };
}

function getLastSixMonths() {
    const months = [];
    const today = new Date();

    for (let index = 5; index >= 0; index -= 1) {
        const date = new Date(today.getFullYear(), today.getMonth() - index, 1);
        months.push({
            key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
            label: date.toLocaleDateString('en-US', { month: 'short' })
        });
    }

    return months;
}

function getMonthlyTotals(expenses) {
    const months = getLastSixMonths();
    const totals = Object.fromEntries(
        months.map((month) => [month.key, { income: 0, expense: 0 }])
    );

    expenses.forEach((expense) => {
        if (typeof expense.date !== 'string') {
            return;
        }

        const monthKey = expense.date.slice(0, 7);
        const amount = Number(expense.amount);

        if (!totals[monthKey] || !Number.isFinite(amount)) {
            return;
        }

        if (expense.type === 'income') {
            totals[monthKey].income += amount;
        } else if (expense.type === 'expense') {
            totals[monthKey].expense += amount;
        }
    });

    return {
        labels: months.map((month) => month.label),
        income: months.map((month) => totals[month.key].income),
        expense: months.map((month) => totals[month.key].expense)
    };
}

function getCategoryTotals(expenses) {
    const totals = {};

    expenses.forEach((expense) => {
        const amount = Number(expense.amount);
        if (expense.type !== 'expense' || !Number.isFinite(amount)) {
            return;
        }

        const category = String(expense.category || 'Other');
        totals[category] = (totals[category] || 0) + amount;
    });

    return {
        labels: Object.keys(totals),
        values: Object.values(totals)
    };
}

function drawCharts(expenses) {
    if (typeof Chart === 'undefined') {
        return;
    }

    const colors = getThemeColors();
    const monthly = getMonthlyTotals(expenses);
    const categories = getCategoryTotals(expenses);
    const incomeExpenseCanvas = document.getElementById('income-expense-chart');
    const categoryCanvas = document.getElementById('category-chart');
    const incomeExpenseEmpty = document.getElementById('income-expense-empty');
    const categoryEmpty = document.getElementById('category-empty');

    const hasMonthlyData = monthly.income.some((amount) => amount > 0) ||
        monthly.expense.some((amount) => amount > 0);
    const hasCategoryData = categories.values.some((amount) => amount > 0);

    incomeExpenseCanvas.hidden = !hasMonthlyData;
    incomeExpenseEmpty.hidden = hasMonthlyData;
    categoryCanvas.hidden = !hasCategoryData;
    categoryEmpty.hidden = hasCategoryData;

    if (!hasMonthlyData) {
        incomeExpenseChart?.destroy();
        incomeExpenseChart = null;
    } else {
        incomeExpenseChart?.destroy();
        incomeExpenseChart = new Chart(incomeExpenseCanvas, {
            type: 'line',
            data: {
                labels: monthly.labels,
                datasets: [
                    {
                        label: 'Income',
                        data: monthly.income,
                        borderColor: colors.income,
                        backgroundColor: colors.income,
                        tension: 0.35,
                        fill: false
                    },
                    {
                        label: 'Expenses',
                        data: monthly.expense,
                        borderColor: colors.expense,
                        backgroundColor: colors.expense,
                        tension: 0.35,
                        fill: false
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        labels: { color: colors.text }
                    }
                },
                scales: {
                    x: {
                        ticks: { color: colors.text },
                        grid: { color: colors.grid }
                    },
                    y: {
                        beginAtZero: true,
                        ticks: { color: colors.text },
                        grid: { color: colors.grid }
                    }
                }
            }
        });
    }

    if (!hasCategoryData) {
        categoryChart?.destroy();
        categoryChart = null;
    } else {
        categoryChart?.destroy();
        categoryChart = new Chart(categoryCanvas, {
            type: 'doughnut',
            data: {
                labels: categories.labels,
                datasets: [{
                    data: categories.values,
                    backgroundColor: [
                        '#2563eb',
                        '#f97316',
                        '#16a34a',
                        '#8b5cf6',
                        '#ec4899',
                        '#06b6d4'
                    ],
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { color: colors.text }
                    }
                }
            }
        });
    }
}

function applyTheme(theme) {
    const isDark = theme === 'dark';
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
    localStorage.setItem('expense-tracker-theme', isDark ? 'dark' : 'light');

    if (themeToggle) {
        themeToggle.textContent = isDark ? '☀️' : '🌙';
        themeToggle.setAttribute(
            'aria-label',
            isDark ? 'Switch to light mode' : 'Switch to dark mode'
        );
        themeToggle.title = isDark ? 'Switch to light mode' : 'Switch to dark mode';
    }

    drawCharts(loadExpenses());
}

function toggleTheme() {
    const isDark = document.documentElement.dataset.theme === 'dark';
    applyTheme(isDark ? 'light' : 'dark');
}

function setActiveMenuItem(activeLink) {
    [dashboardLink, transactionsLink].forEach((link) => {
        if (!link) {
            return;
        }

        const isActive = link === activeLink;
        link.classList.toggle('active', isActive);
        if (isActive) {
            link.setAttribute('aria-current', 'page');
        } else {
            link.removeAttribute('aria-current');
        }
    });
}

function scrollToSection(section, activeLink) {
    if (!section) {
        return;
    }

    setActiveMenuItem(activeLink);
    section.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
    });
}

function refreshApp(expenses) {
    renderExpenses(expenses);
    updateSummaryCard(expenses);
    animateStatNumbers();
    updateBalanceCardStyle();
    drawCharts(expenses);
}

function animateStatNumbers() {
    const statIds = ['total-income', 'total-expenses', 'current-balance'];
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    statIds.forEach((id) => {
        const element = document.getElementById(id);
        if (!element) {
            return;
        }

        const target = Number.parseFloat(element.textContent) || 0;
        if (reduceMotion) {
            element.textContent = target.toFixed(2);
            return;
        }

        const startTime = performance.now();
        const duration = 600;

        function updateNumber(currentTime) {
            const progress = Math.min((currentTime - startTime) / duration, 1);
            const easedProgress = 1 - Math.pow(1 - progress, 3);
            element.textContent =
                (target * easedProgress).toFixed(2);
            if (id === 'current-balance') {
                updateBalanceCardStyle();
            }

            if (progress < 1) {
                requestAnimationFrame(updateNumber);
            }
        }

        element.textContent = '0.00';
        requestAnimationFrame(updateNumber);
    });
}

function updateBalanceCardStyle() {
    const balanceAmount = document.getElementById('current-balance');
    const balanceCard = balanceAmount?.closest('.balance-card');

    if (!balanceCard) {
        return;
    }

    balanceCard.classList.toggle(
        'negative',
        Number.parseFloat(balanceAmount.textContent) < 0
    );
}

function createDeleteButton(index) {
    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.textContent = 'Delete';
    deleteButton.addEventListener('click', () => {
        if (!window.confirm('Delete this transaction?')) {
            return;
        }

        const row = deleteButton.closest('tr');
        if (row) {
            row.classList.add('row-exit');
        }

        window.setTimeout(() => {
            deleteExpense(index);
            refreshApp(loadExpenses());
            showToast('Expense deleted');
        }, 220);
    });

    return deleteButton;
}

function createBadge(text, className) {
    const badge = document.createElement('span');
    badge.className = className;
    badge.textContent = text;
    return badge;
}

function createExpenseItem(expense, index) {
    const row = document.createElement('tr');
    row.className = 'row-enter';
    row.style.animationDelay = `${Math.min(index * 35, 210)}ms`;
    const amount = Number(expense.amount);
    const safeAmount = Number.isFinite(amount) ? amount : 0;
    const type = String(expense.type);

    const nameCell = document.createElement('td');
    nameCell.className = 'expense-name';
    nameCell.textContent = String(expense.title);

    const amountCell = document.createElement('td');
    amountCell.className =
        type === 'income' ? 'expense-amount income' : 'expense-amount expense';

    const sign = type === 'income' ? '+' : '-';
    amountCell.textContent = `${sign}₹${safeAmount.toFixed(2)}`;

    const typeCell = document.createElement('td');
    typeCell.appendChild(
        createBadge(type, `badge type-badge ${type}`)
    );

    const categoryCell = document.createElement('td');
    categoryCell.appendChild(
        createBadge(String(expense.category), 'badge category-badge')
    );

    const dateCell = document.createElement('td');
    dateCell.textContent = String(expense.date);

    const actionCell = document.createElement('td');
    actionCell.appendChild(createDeleteButton(index));

    row.append(
        nameCell,
        amountCell,
        typeCell,
        categoryCell,
        dateCell,
        actionCell
    );

    return row;
}

function renderExpenses(expenses) {
    expenseList.replaceChildren();

    if (expenses.length === 0) {
        const emptyRow = document.createElement('tr');
        emptyRow.className = 'empty-row';
        const emptyCell = document.createElement('td');
        emptyCell.colSpan = 6;

        const emptyState = document.createElement('div');
        emptyState.className = 'empty-state';
        const emoji = document.createElement('span');
        emoji.textContent = '📭';
        const message = document.createElement('p');
        message.textContent = 'No expenses yet. Add your first one!';

        emptyState.append(emoji, message);
        emptyCell.appendChild(emptyState);
        emptyRow.appendChild(emptyCell);
        expenseList.appendChild(emptyRow);
        return;
    }

    expenses.forEach((expense, index) => {
        expenseList.appendChild(createExpenseItem(expense, index));
    });
}

function getFormData() {
    return {
        title: expenseNameInput.value.trim(),
        amount: parseFloat(amountInput.value),
        type: amountTypeInput.value,
        category: categoryInput.value,
        date: dateInput.value
    };
}

function isValidExpense(expense) {
    return Boolean(
        expense.title &&
        Number.isFinite(expense.amount) &&
        expense.amount >= 0 &&
        expense.type &&
        expense.category &&
        expense.date
    );
}

function showToast(message) {
    if (!toast) {
        return;
    }

    toast.textContent = message;
    toast.classList.remove('show');
    void toast.offsetWidth;
    toast.classList.add('show');
}

function openExpenseModal() {
    if (!expenseModal) {
        return;
    }
    if (expenseModal.open) {
        return;
    }

    if (typeof expenseModal.showModal === 'function') {
        expenseModal.showModal();
    } else {
        expenseModal.setAttribute('open', '');
    }

    window.setTimeout(() => expenseNameInput?.focus(), 100);
}

function closeExpenseModal() {
    if (!expenseModal) {
        return;
    }
    if (!expenseModal.open) {
        return;
    }

    expenseModal.classList.add('closing');
    window.setTimeout(() => {
        expenseModal.classList.remove('closing');
        if (typeof expenseModal.close === 'function') {
            expenseModal.close();
        } else {
            expenseModal.removeAttribute('open');
        }
    }, 200);
}

function formatIndianAmount(value) {
    const amount = Number(value);
    if (!Number.isFinite(amount) || amount <= 0) {
        return '';
    }

    return `₹${new Intl.NumberFormat('en-IN', {
        maximumFractionDigits: 2
    }).format(amount)}`;
}

function addRipple(event) {
    const button = event.target.closest('button');
    if (!button) {
        return;
    }

    const bounds = button.getBoundingClientRect();
    const size = Math.max(bounds.width, bounds.height);
    const ripple = document.createElement('span');
    ripple.className = 'ripple';
    ripple.style.width = `${size}px`;
    ripple.style.height = `${size}px`;
    ripple.style.left = `${event.clientX - bounds.left - size / 2}px`;
    ripple.style.top = `${event.clientY - bounds.top - size / 2}px`;
    button.appendChild(ripple);
    window.setTimeout(() => ripple.remove(), 550);
}

function handleExpenseSubmit(event) {
    event.preventDefault();

    const formData = getFormData();

    if (!isValidExpense(formData)) {
        return;
    }

    const expenses = loadExpenses();
    expenses.push({
        id: Date.now(),
        ...formData
    });

    saveExpenses(expenses);
    refreshApp(expenses);
    expenseForm.reset();
    if (amountFormatHint) {
        amountFormatHint.textContent = '';
    }
    showToast('Expense added');
    closeExpenseModal();
}

expenseForm.addEventListener('submit', handleExpenseSubmit);

themeToggle?.addEventListener('click', toggleTheme);
openExpenseModalButton?.addEventListener('click', openExpenseModal);
closeExpenseModalButton?.addEventListener('click', closeExpenseModal);

dashboardLink?.addEventListener('click', (event) => {
    event.preventDefault();
    scrollToSection(dashboardSection, dashboardLink);
});

transactionsLink?.addEventListener('click', (event) => {
    event.preventDefault();
    scrollToSection(transactionsSection, transactionsLink);
});

expenseModal?.addEventListener('click', (event) => {
    if (event.target === expenseModal) {
        closeExpenseModal();
    }
});

amountInput?.addEventListener('input', () => {
    if (amountFormatHint) {
        amountFormatHint.textContent = formatIndianAmount(amountInput.value);
    }
});

document.addEventListener('click', addRipple);

document.addEventListener('keydown', (event) => {
    const target = event.target;
    const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement;

    if (event.key === 'Escape' && expenseModal?.open) {
        event.preventDefault();
        closeExpenseModal();
    } else if (
        event.key.toLowerCase() === 'n' &&
        !isTyping &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
    ) {
        event.preventDefault();
        openExpenseModal();
    }
});

document.addEventListener('DOMContentLoaded', () => {
    const savedTheme = localStorage.getItem('expense-tracker-theme');
    applyTheme(savedTheme === 'light' ? 'light' : 'dark');
    refreshApp(loadExpenses());
});
