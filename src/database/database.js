import * as SQLite from 'expo-sqlite';
import * as FileSystem from 'expo-file-system/legacy';

const DB_NAME = 'fintrack.db';
let dbInstance = null;

export const initDatabase = async (retry = true) => {
  try {
    if (!dbInstance) {
      dbInstance = await SQLite.openDatabaseAsync(DB_NAME);
    }
    const db = dbInstance;
    await db.execAsync('PRAGMA foreign_keys = ON;');

    // Migrations
    const tInfo = await db.getAllAsync("PRAGMA table_info(transactions)");
    if (!tInfo.some(c => c.name === 'image_uri')) {
      try { await db.execAsync("ALTER TABLE transactions ADD COLUMN image_uri TEXT"); } catch (e) { }
    }
    const cInfo = await db.getAllAsync("PRAGMA table_info(categories)");
    if (!cInfo.some(c => c.name === 'type')) {
      const count = await db.getFirstAsync("SELECT count(*) as count FROM sqlite_master WHERE type='table' AND name='categories'");
      if (count && count.count > 0) {
        await db.execAsync("ALTER TABLE categories ADD COLUMN type TEXT DEFAULT 'expense'");
        await db.runAsync("UPDATE categories SET type = 'income' WHERE name = 'Salary'");
      }
    }

    // Tables
    await db.execAsync(`
        CREATE TABLE IF NOT EXISTS categories (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          icon TEXT NOT NULL,
          type TEXT NOT NULL DEFAULT 'expense',
          monthly_budget REAL DEFAULT 0
        );
      `);
    await db.execAsync(`
        CREATE TABLE IF NOT EXISTS settings (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL
        );
      `);
    await db.execAsync(`
        CREATE TABLE IF NOT EXISTS transactions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          amount REAL NOT NULL,
          date TEXT NOT NULL,
          description TEXT,
          category_id INTEGER,
          type TEXT NOT NULL,
          image_uri TEXT,
          FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE CASCADE
        );
      `);
    await db.execAsync(`
        CREATE TABLE IF NOT EXISTS goals (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          target_amount REAL NOT NULL,
          current_amount REAL DEFAULT 0,
          deadline TEXT,
          icon TEXT DEFAULT 'target',
          color TEXT DEFAULT '#4facfe'
        );
      `);
    await db.execAsync(`
        CREATE TABLE IF NOT EXISTS recurring_rules (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          description TEXT NOT NULL,
          amount REAL NOT NULL,
          category_id INTEGER,
          type TEXT NOT NULL,
          frequency TEXT NOT NULL DEFAULT 'monthly',
          day_of_month INTEGER NOT NULL DEFAULT 1,
          last_run_date TEXT,
          FOREIGN KEY (category_id) REFERENCES categories (id)
        );
      `);

    // Indices
    await db.execAsync('CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions (date);');
    await db.execAsync('CREATE INDEX IF NOT EXISTS idx_transactions_category_id ON transactions (category_id);');
    await db.execAsync('CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions (type);');

    // Seeding
    const categories = await db.getAllAsync('SELECT * FROM categories');
    if (categories.length === 0) {
      await db.runAsync("INSERT INTO categories (name, icon, type, monthly_budget) VALUES (?, ?, ?, ?)", 'Food', 'food', 'expense', 5000);
      await db.runAsync("INSERT INTO categories (name, icon, type, monthly_budget) VALUES (?, ?, ?, ?)", 'Transport', 'car', 'expense', 2000);
      await db.runAsync("INSERT INTO categories (name, icon, type, monthly_budget) VALUES (?, ?, ?, ?)", 'Rent', 'home', 'expense', 15000);
      await db.runAsync("INSERT INTO categories (name, icon, type, monthly_budget) VALUES (?, ?, ?, ?)", 'Salary', 'cash', 'income', 0);
      await db.runAsync("INSERT INTO categories (name, icon, type, monthly_budget) VALUES (?, ?, ?, ?)", 'Entertainment', 'movie', 'expense', 1000);
    }
  } catch (error) {
    if (retry) {
      console.warn("Database initialization failed.", error);
      // We do NOT auto-delete user data here. 
      // It's safer to let the app crash or show an error screen than to wipe financial data silently.
      throw new Error(`Database Error: ${error.message}`);
    }
    throw error;
  }
};

export const closeDatabase = async () => {
  if (dbInstance) {
    await dbInstance.closeAsync();
    dbInstance = null;
  }
};

const getDb = async () => { if (!dbInstance) { dbInstance = await SQLite.openDatabaseAsync(DB_NAME); } return dbInstance; };

export const DataManager = {
  getTransactions: async () => {
    const db = await getDb();
    return await db.getAllAsync('SELECT t.*, c.name as category_name, c.icon as category_icon FROM transactions t LEFT JOIN categories c ON t.category_id = c.id ORDER BY date DESC');
  },
  addTransaction: async (transaction) => {
    const db = await getDb();
    const { amount, date, description, category_id, type, image_uri } = transaction;
    const sql = 'INSERT INTO transactions (amount, date, description, category_id, type, image_uri) VALUES (?, ?, ?, ?, ?, ?)';
    return await db.runAsync(sql, amount, date, description || '', category_id, type, image_uri || null);
  },
  deleteTransaction: async (id) => { const db = await getDb(); return await db.runAsync('DELETE FROM transactions WHERE id = ?', id); },
  getCategories: async () => { const db = await getDb(); return await db.getAllAsync('SELECT * FROM categories'); },
  addCategory: async (cat) => { const db = await getDb(); return await db.runAsync('INSERT INTO categories (name, icon, type, monthly_budget) VALUES (?, ?, ?, ?)', cat.name, cat.icon, cat.type, cat.monthly_budget || 0); },
  updateCategory: async (category) => {
    const db = await getDb();
    return await db.runAsync(
      'UPDATE categories SET name = ?, icon = ?, monthly_budget = ? WHERE id = ?',
      category.name,
      category.icon,
      category.monthly_budget || 0,
      category.id
    );
  },
  deleteCategorySafe: async (id) => {
    const db = await getDb();
    // 1. Unlink transactions first (prevent Cascade Delete)
    await db.runAsync('UPDATE transactions SET category_id = NULL WHERE category_id = ?', id);
    // 2. Delete the category
    return await db.runAsync('DELETE FROM categories WHERE id = ?', id);
  },
  getStats: async (startDate, endDate) => {
    const db = await getDb();
    // 1. Get Total Balance (All Time) - Income - Expenses
    const balanceSql = "SELECT SUM(CASE WHEN type = 'income' THEN amount ELSE -amount END) as balance FROM transactions";
    const balanceRes = await db.getAllAsync(balanceSql);
    const totalBalance = balanceRes[0]?.balance || 0;

    // 2. Get Period Stats (Income/Expense for the selected range)
    let periodIncome = 0;
    let periodExpense = 0;

    if (startDate && endDate) {
      const statsSql = "SELECT SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as income, SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expense FROM transactions WHERE date BETWEEN ? AND ?";
      const statsRes = await db.getAllAsync(statsSql, startDate, endDate);
      periodIncome = statsRes[0]?.income || 0;
      periodExpense = statsRes[0]?.expense || 0;
    } else {
      // Fallback to all time if no dates provided (legacy support)
      const allStatsSql = "SELECT SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as income, SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expense FROM transactions";
      const allRes = await db.getAllAsync(allStatsSql);
      periodIncome = allRes[0]?.income || 0;
      periodExpense = allRes[0]?.expense || 0;
    }

    return { totalBalance, periodIncome, periodExpense };
  },

  getExpensesByCategory: async (startDate, endDate) => {
    const db = await getDb();

    let whereClause = "WHERE t.type = 'expense'";
    let params = [];

    if (startDate && endDate) {
      whereClause += " AND t.date BETWEEN ? AND ?";
      params = [startDate, endDate];
    }

    const sql = `
      SELECT 
        COALESCE(c.name, 'Uncategorized') as name, 
        SUM(t.amount) as total 
      FROM transactions t 
      LEFT JOIN categories c ON t.category_id = c.id 
      ${whereClause}
      GROUP BY IFNULL(c.id, -1)
      ORDER BY total DESC
    `;
    return await db.getAllAsync(sql, ...params);
  },
  setSetting: async (k, v) => { const db = await getDb(); return await db.runAsync('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', k, String(v)); },
  getSetting: async (k) => { try { const db = await getDb(); const r = await db.getAllAsync('SELECT value FROM settings WHERE key = ?', k); if (r.length > 0) return r[0].value; return null; } catch (e) { return null; } },
  clearAllData: async () => { const db = await getDb(); await db.execAsync('DELETE FROM transactions; DELETE FROM categories; DELETE FROM goals; DELETE FROM recurring_rules;'); await initDatabase(false); }, // simplified clear
  getGoals: async () => { const db = await getDb(); return await db.getAllAsync('SELECT * FROM goals'); },
  addGoal: async (g) => { const db = await getDb(); return await db.runAsync('INSERT INTO goals (name, target_amount, deadline, icon, color) VALUES (?, ?, ?, ?, ?)', g.name, g.target_amount, g.deadline, g.icon || 'target', g.color || '#4facfe'); },
  updateGoal: async (g) => {
    const db = await getDb();
    return await db.runAsync(
      'UPDATE goals SET name = ?, target_amount = ?, deadline = ?, icon = ?, color = ? WHERE id = ?',
      g.name, g.target_amount, g.deadline, g.icon || 'target', g.color || '#4facfe', g.id
    );
  },
  updateGoalAmount: async (id, a) => { const db = await getDb(); return await db.runAsync('UPDATE goals SET current_amount = ? WHERE id = ?', a, id); },
  deleteGoal: async (id) => { const db = await getDb(); return await db.runAsync('DELETE FROM goals WHERE id = ?', id); },
  getRecurringRules: async () => { const db = await getDb(); return await db.getAllAsync('SELECT r.*, c.name as category_name FROM recurring_rules r LEFT JOIN categories c ON r.category_id = c.id'); },
  addRecurringRule: async (r) => { const db = await getDb(); return await db.runAsync('INSERT INTO recurring_rules (description, amount, category_id, type, frequency, day_of_month, last_run_date) VALUES (?, ?, ?, ?, ?, ?, ?)', r.description, r.amount, r.category_id, r.type, r.frequency, r.day_of_month, null); },
  updateRecurringRule: async (r) => {
    const db = await getDb();
    // note: we do NOT update last_run_date here to avoid skipping or double-charging logic complexities for now.
    return await db.runAsync(
      'UPDATE recurring_rules SET description = ?, amount = ?, category_id = ?, type = ?, frequency = ?, day_of_month = ? WHERE id = ?',
      r.description, r.amount, r.category_id, r.type, r.frequency, r.day_of_month, r.id
    );
  },
  deleteRecurringRule: async (id) => { const db = await getDb(); return await db.runAsync('DELETE FROM recurring_rules WHERE id = ?', id); },
  updateRuleLastRun: async (id, d) => { const db = await getDb(); return await db.runAsync('UPDATE recurring_rules SET last_run_date = ? WHERE id = ?', d, id); },
  ensureImportedCategory: async () => { const db = await getDb(); const r = await db.getAllAsync("SELECT * FROM categories WHERE name = 'Imported'"); if (r.length > 0) return r[0].id; const i = await db.runAsync("INSERT INTO categories (name, icon, type, monthly_budget) VALUES (?, ?, ?, ?)", 'Imported', 'bank-transfer', 'expense', 0); return i.lastInsertRowId; },
  findTransactionsByAmount: async (a) => { const db = await getDb(); return await db.getAllAsync('SELECT * FROM transactions WHERE amount = ?', a); },
  getTransactionById: async (id) => { const db = await getDb(); const res = await db.getAllAsync('SELECT t.*, c.name as category_name, c.icon as category_icon FROM transactions t LEFT JOIN categories c ON t.category_id = c.id WHERE t.id = ?', id); return res[0]; },
  checkTransactionExists: async (amount, date, description, type) => {
    const db = await getDb();
    const res = await db.getAllAsync(
      'SELECT id FROM transactions WHERE amount = ? AND date = ? AND description = ? AND type = ?',
      amount, date, description || '', type
    );
    return res.length > 0;
  },

  closeDatabase: async () => { await closeDatabase(); }
};
