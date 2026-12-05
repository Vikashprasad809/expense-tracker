const storageKey = 'expenses-tracker';

export function loadExpenses() {
    try {
        const expenses = localStorage.getItem(storageKey);
        if (!expenses) {
            return [];
        }

        const parsedExpenses = JSON.parse(expenses);
        return Array.isArray(parsedExpenses) ? parsedExpenses : [];
    } catch (error) {
        console.error('Unable to load saved expenses.', error);
        return [];
    }
}

export function saveExpenses(expenses) {
    try {
        localStorage.setItem(storageKey, JSON.stringify(expenses));
    } catch (error) {
        console.error('Unable to save expenses.', error);
    }
}

export function deleteExpense(index) {
    const expenses = loadExpenses();

    if (Number.isInteger(index) && index >= 0 && index < expenses.length) {
        expenses.splice(index, 1);
        saveExpenses(expenses);
    }
}