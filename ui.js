import {
    calculatorTotalIncome,
    calculatorTotalExpense,
    calculatorBalance
} from './calculator.js';

export function updateSummaryCard(expenses) {
    const incomeElement = document.getElementById('total-income');
    const expenseElement = document.getElementById('total-expenses');
    const balanceElement = document.getElementById('current-balance');

    if (!incomeElement || !expenseElement || !balanceElement) {
        return;
    }

    const totalIncome = calculatorTotalIncome(expenses);
    const totalExpense = calculatorTotalExpense(expenses);
    const balance = calculatorBalance(expenses);

    incomeElement.textContent = totalIncome.toFixed(2);
    expenseElement.textContent = totalExpense.toFixed(2);
    balanceElement.textContent = balance.toFixed(2);
}
