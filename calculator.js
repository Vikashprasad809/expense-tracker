export function calculatorTotalIncome(expenses) {
    let total = 0;

    for (const expense of expenses) {
        if (expense.type === 'income') {
            const amount = Number(expense.amount);
            if (Number.isFinite(amount)) {
                total += amount;
            }
        }
    }

    return total;
}

export function calculatorTotalExpense(expenses) {
    let total = 0;

    for (const expense of expenses) {
        if (expense.type === 'expense') {
            const amount = Number(expense.amount);
            if (Number.isFinite(amount)) {
                total += amount;
            }
        }
    }

    return total;
}

export function calculatorBalance(expenses) {
    const totalIncome = calculatorTotalIncome(expenses);
    const totalExpense = calculatorTotalExpense(expenses);
    return totalIncome - totalExpense;
}
