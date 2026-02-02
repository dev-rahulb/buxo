import { create } from 'zustand';
import { Platform } from 'react-native';
import { DataManager } from '../database/database';
import { startOfMonth, endOfMonth, format } from 'date-fns';
import SmsService from '../services/smsService';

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
        const end = format(endOfMonth(currentDate), 'yyyy-MM-dd') + 'T23:59:59';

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
            const end = format(endOfMonth(currentDate), 'yyyy-MM-dd') + 'T23:59:59';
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
            const end = format(endOfMonth(currentDate), 'yyyy-MM-dd') + 'T23:59:59';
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

    syncFromSms: async () => {
        if (Platform.OS !== 'android') {
            set({ error: 'SMS Sync is only available on Android' });
            return;
        }

        set({ isLoading: true, error: null, successMessage: null });
        try {
            // 1. Get last sync time
            const lastSyncStr = await DataManager.getSetting('last_sms_sync');
            const lastSync = lastSyncStr ? parseInt(lastSyncStr, 10) : 0;

            // 2. Fetch new messages
            const newTransactions = await SmsService.syncSms(lastSync);

            if (newTransactions.length === 0) {
                // No new items. Safe to assume we are up to date.
                // However, only update to 'now' if we are sure we scanned everything.
                // But with 'minDate', we receive nothing new. So updating usage marker to 'now' is acceptable 
                // to avoid querying old ranges next time if user opened app but had no SMS.
                // But let's be conservative: only update if we process things, or if we want to "catch up" the pointer.
                // If we don't update, we just query > lastSync again next time (cheap).
                set({ isLoading: false, successMessage: 'No new transactions found.' });
                return;
            }

            // Sort by date (oldest to newest) to process naturally
            newTransactions.sort((a, b) => new Date(a.date) - new Date(b.date));

            // 3. Process and Insert
            let addedCount = 0;
            let maxProcessedDate = lastSync;

            // Ensure we have categories loaded
            let categories = get().categories;
            if (categories.length === 0) {
                categories = await DataManager.getCategories();
            }

            for (const txn of newTransactions) {
                const txnDateObj = new Date(txn.date);
                const txnTime = txnDateObj.getTime();

                // Check for duplicates in DB
                // Since SMS doesn't have a unique ID that we store, we check (Amount + Date + Desc + Type)
                const exists = await DataManager.checkTransactionExists(
                    txn.amount,
                    txn.date,
                    txn.description,
                    txn.type
                );

                if (!exists) {
                    // Find category ID based on name match
                    const category = categories.find(c => c.name.toLowerCase() === txn.categoryName.toLowerCase());
                    const categoryId = category ? category.id : null;

                    await DataManager.addTransaction({
                        amount: txn.amount,
                        date: txn.date,
                        description: txn.description,
                        type: txn.type,
                        category_id: categoryId,
                        image_uri: null
                    });
                    addedCount++;
                }

                if (txnTime > maxProcessedDate) {
                    maxProcessedDate = txnTime;
                }
            }

            // 4. Update last sync time
            // We set it to maxProcessedDate + 1ms so we don't fetch the same message again (if filter is >=)
            if (maxProcessedDate > lastSync) {
                await DataManager.setSetting('last_sms_sync', maxProcessedDate + 1);
            }

            // 5. Refresh Data
            await get().fetchData();

            set({
                isLoading: false,
                successMessage: `Synced ${addedCount} transactions from SMS!`,
                // Optionally update categories if we re-fetched them inside? No need, fetchData does it.
            });

        } catch (error) {
            console.error(error);
            set({ isLoading: false, error: 'Failed to sync SMS: ' + error.message });
        }
    },

    resetMessages: () => set({ error: null, successMessage: null }),
}));

export default useStore;
