import { create } from 'zustand';
import { DataManager } from '../database/database';
import { startOfMonth, endOfMonth, format } from 'date-fns';

const useStore = create((set, get) => ({
    transactions: [],
    categories: [],

    // Stats now include period data
    stats: { totalBalance: 0, periodIncome: 0, periodExpense: 0 },
    expenseStats: [],

    // View State
    currentDate: new Date(),

    isLoading: false,
    error: null,
    successMessage: null,

    setCurrentDate: (date) => {
        set({ currentDate: date });
        get().fetchData();
    },

    fetchData: async () => {
        set({ isLoading: true, error: null });
        const { currentDate } = get();

        // Define Period
        const start = format(startOfMonth(currentDate), 'yyyy-MM-dd');
        const end = format(endOfMonth(currentDate), 'yyyy-MM-dd');

        try {
            const [transactions, categories, stats, expenseStats] = await Promise.all([
                DataManager.getTransactions(), // Still fetch all for history/timeline
                DataManager.getCategories(),
                DataManager.getStats(start, end),
                DataManager.getExpensesByCategory(start, end)
            ]);
            set({ transactions, categories, stats, expenseStats, isLoading: false });
        } catch (error) {
            console.error('Error fetching data:', error);
            set({ isLoading: false, error: 'Failed to fetch data' });
        }
    },

    addTransaction: async (transaction) => {
        set({ isLoading: true, error: null, successMessage: null });
        const { currentDate } = get();
        try {
            const result = await DataManager.addTransaction(transaction);
            const newTransaction = await DataManager.getTransactionById(result.lastInsertRowId);

            // Refresh stats for current view
            const start = format(startOfMonth(currentDate), 'yyyy-MM-dd');
            const end = format(endOfMonth(currentDate), 'yyyy-MM-dd');
            const stats = await DataManager.getStats(start, end);
            const expenseStats = await DataManager.getExpensesByCategory(start, end);

            set(state => ({
                transactions: [newTransaction, ...state.transactions],
                stats,
                expenseStats,
                isLoading: false,
                successMessage: 'Transaction added successfully!'
            }));
            return true;
        } catch (error) {
            console.error(error);
            set({ isLoading: false, error: 'Failed to add transaction' });
            return false;
        }
    },

    addCategory: async (category) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            await DataManager.addCategory(category);
            // Categories are small, full refresh is fine
            const categories = await DataManager.getCategories();
            set({ categories, isLoading: false, successMessage: 'Category added successfully' });
            return true;
        } catch (error) {
            set({ isLoading: false, error: 'Failed to add category' });
            return false;
        }
    },

    deleteTransaction: async (id) => {
        set({ isLoading: true, error: null, successMessage: null });
        const { currentDate } = get();
        try {
            await DataManager.deleteTransaction(id);
            // Remove locally
            set(state => {
                const updated = state.transactions.filter(t => t.id !== id);
                return { transactions: updated };
            });

            // Update stats for current view
            const start = format(startOfMonth(currentDate), 'yyyy-MM-dd');
            const end = format(endOfMonth(currentDate), 'yyyy-MM-dd');
            const stats = await DataManager.getStats(start, end);
            const expenseStats = await DataManager.getExpensesByCategory(start, end);

            set({ stats, expenseStats, isLoading: false, successMessage: 'Transaction deleted successfully' });
            return true;
        } catch (error) {
            set({ isLoading: false, error: 'Failed to delete transaction' });
            return false;
        }
    },

    updateCategory: async (category) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            await DataManager.updateCategory(category);
            const categories = await DataManager.getCategories();
            // Also refresh stats/expenses if name changed (expenses chart uses names)
            const expenseStats = await DataManager.getExpensesByCategory();
            // Refetch transactions to reflect name changes in history
            const transactions = await DataManager.getTransactions();
            set({ categories, expenseStats, transactions, isLoading: false, successMessage: 'Category updated!' });
            return true;
        } catch (error) {
            set({ isLoading: false, error: 'Failed to update category' });
            return false;
        }
    },

    deleteCategory: async (id) => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            await DataManager.deleteCategorySafe(id);
            const categories = await DataManager.getCategories();
            // Refresh stats because transactions are now Uncategorized
            const expenseStats = await DataManager.getExpensesByCategory();
            const transactions = await DataManager.getTransactions();
            set({ categories, expenseStats, transactions, isLoading: false, successMessage: 'Category deleted. Transactions preserved.' });
            return true;
        } catch (error) {
            set({ isLoading: false, error: 'Failed to delete category' });
            return false;
        }
    },

    clearAllData: async () => {
        set({ isLoading: true, error: null, successMessage: null });
        try {
            await DataManager.clearAllData();
            // Reset state
            set({
                transactions: [],
                categories: [],
                stats: { total_income: 0, total_expense: 0 },
                expenseStats: [],
                isLoading: false,
                successMessage: 'All data cleared'
            });
            // Re-fetch default categories that usually get re-seeded
            const categories = await DataManager.getCategories();
            set({ categories });
            return true;
        } catch (error) {
            set({ isLoading: false, error: 'Failed to clear data' });
            return false;
        }
    },

    resetMessages: () => set({ error: null, successMessage: null }),
}));

export default useStore;
