import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { DataManager } from '../database/database';

export const exportDataToCSV = async () => {
    try {
        const transactions = await DataManager.getTransactions();

        if (!transactions || transactions.length === 0) {
            throw new Error("No transactions to export.");
        }

        // 1. Convert to CSV format with proper escaping
        const header = "ID,Date,Amount,Type,Category,Description\n";

        const escapeCsv = (str) => {
            if (!str) return '';
            const s = String(str);
            if (s.includes('"') || s.includes(',') || s.includes('\n')) {
                return `"${s.replace(/"/g, '""')}"`;
            }
            return s;
        };

        const rows = transactions.map(t => {
            const date = new Date(t.date).toLocaleString();
            return [
                t.id,
                escapeCsv(date),
                t.amount,
                t.type,
                escapeCsv(t.category_name),
                escapeCsv(t.description)
            ].join(',');
        }).join('\n');

        const csvContent = header + rows;

        // 2. Write to a temporary file
        const fileUri = FileSystem.cacheDirectory + 'FinTrack_Export.csv';
        await FileSystem.writeAsStringAsync(fileUri, csvContent, { encoding: 'utf8' });

        // 3. Share the file
        const canShare = await Sharing.isAvailableAsync();
        if (canShare) {
            await Sharing.shareAsync(fileUri, {
                mimeType: 'text/csv',
                dialogTitle: 'Export FinTrack Data'
            });
        } else {
            throw new Error("Sharing is not available on this device");
        }
    } catch (error) {
        console.error("Export Error:", error);
        throw error;
    }
};

export const exportDatabaseFile = async () => {
    try {
        const dbDir = FileSystem.documentDirectory + 'SQLite/';
        const dbName = 'fintrack.db';
        const dbUri = dbDir + dbName;

        const fileInfo = await FileSystem.getInfoAsync(dbUri);
        if (!fileInfo.exists) {
            throw new Error("Database file not found: " + dbUri);
        }

        const canShare = await Sharing.isAvailableAsync();
        if (canShare) {
            await Sharing.shareAsync(dbUri, {
                mimeType: 'application/x-sqlite3',
                dialogTitle: 'Backup FinTrack Database'
            });
        } else {
            throw new Error("Sharing is not available on this device");
        }
    } catch (error) {
        console.error("Backup Error:", error);
        throw error;
    }
};

export const importDatabaseFile = async () => {
    try {
        const result = await DocumentPicker.getDocumentAsync({
            type: '*/*', // Allow any type, but ideally 'application/x-sqlite3' or .db
            copyToCacheDirectory: true,
            multiple: false
        });

        if (result.canceled || !result.assets || result.assets.length === 0) {
            return false;
        }

        const sourceUri = result.assets[0].uri;
        const dbDir = FileSystem.documentDirectory + 'SQLite/';
        const dbName = 'fintrack.db';
        const targetUri = dbDir + dbName;

        // Ensure directory exists
        const dirInfo = await FileSystem.getInfoAsync(dbDir);
        if (!dirInfo.exists) {
            await FileSystem.makeDirectoryAsync(dbDir, { intermediates: true });
        }

        // Close existing DB connection to safely overwrite
        await DataManager.closeDatabase();

        // Overwrite existing DB
        await FileSystem.copyAsync({
            from: sourceUri,
            to: targetUri
        });

        return true;
    } catch (error) {
        console.error("Restore Error:", error);
        throw error;
    }
};
