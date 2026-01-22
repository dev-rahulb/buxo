
import SmsAndroid from 'react-native-get-sms-android';
import { PermissionsAndroid, Platform } from 'react-native';

const SMS_FILTER = {
    box: 'inbox',
    maxCount: 100, // Process last 100 messages
};

const KEYWORDS = {
    expense: ['spent', 'debited', 'paid', 'purchase', 'txn', 'transaction', 'transfer to'],
    income: ['credited', 'received', 'refund', 'salary', 'deposit'],
    ignore: ['otp', 'code', 'verification', 'auth', 'bal', 'balance'] // Ignore non-transactional messages
};

const CATEGORY_KEYWORDS = {
    'Food': ['swiggy', 'zomato', 'restaurant', 'cafe', 'food', 'pizza', 'burger', 'dining'],
    'Transport': ['uber', 'ola', 'rapido', 'fuel', 'petrol', 'parking', 'metro', 'train', 'bus'],
    'Entertainment': ['netflix', 'spotify', 'movie', 'cinema', 'theatre', 'prime'],
    'Rent': ['rent', 'landlord', 'maintenance'],
    'Shopping': ['amazon', 'flipkart', 'myntra', 'zara', 'h&m', 'shopping', 'store', 'mart', 'market'],
};

// Regex patterns for extracting amount and merchant
// Matches: Rs. 100, INR 100, INR. 100, Rs 100.00
const AMOUNT_REGEX = /(?:Rs\.?|INR)\s*(\d+(?:,\d+)*(?:\.\d{2})?)/i;

/**
 * Service to handle SMS parsing and classification
 */
const SmsService = {

    /**
     * Request SMS Read Permissions
     */
    requestPermissions: async () => {
        if (Platform.OS === 'android') {
            try {
                const granted = await PermissionsAndroid.request(
                    PermissionsAndroid.PERMISSIONS.READ_SMS,
                    {
                        title: "SMS Permission",
                        message: "This app needs access to your SMS to track your expenses automatically.",
                        buttonNeutral: "Ask Me Later",
                        buttonNegative: "Cancel",
                        buttonPositive: "OK"
                    }
                );
                return granted === PermissionsAndroid.RESULTS.GRANTED;
            } catch (err) {
                console.warn(err);
                return false;
            }
        }
        return false;
    },

    /**
     * Parse a single SMS body to extract transaction details
     */
    parseMessage: (body, date) => {
        const lowerBody = body.toLowerCase();

        // 1. Check if it's a transactional message
        const isExpense = KEYWORDS.expense.some(k => lowerBody.includes(k));
        const isIncome = KEYWORDS.income.some(k => lowerBody.includes(k));

        if (!isExpense && !isIncome) return null;
        if (KEYWORDS.ignore.some(k => lowerBody.includes(k))) return null;

        // 2. Extract Amount
        const amountMatch = body.match(AMOUNT_REGEX);
        if (!amountMatch) return null; // No amount found

        let amountStr = amountMatch[1].replace(/,/g, ''); // Remove commas
        const amount = parseFloat(amountStr);

        if (isNaN(amount)) return null;

        // 3. Extract Description / Merchant
        // This is tricky. Usually "at [Merchant]" or "to [Merchant]" or "Info: [Merchant]"
        // Simple heuristic: Take the first few words or specific patterns
        let description = "Unknown Transaction";
        // Try to find "at ..." or "to ..."
        const merchantMatch = body.match(/(?:at|to|info:?)\s+([a-zA-Z0-9\s\.]+)/i);
        if (merchantMatch && merchantMatch[1]) {
            description = merchantMatch[1].trim(); 
            // Truncate if too long
            if (description.length > 20) description = description.substring(0, 20) + '...';
        } else {
             // Fallback: Use the start of the message
             description = body.substring(0, 20) + '...';
        }

        // 4. Classify Category
        let categoryName = 'Uncategorized';
        for (const [cat, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
            if (keywords.some(k => lowerBody.includes(k) || description.toLowerCase().includes(k))) {
                categoryName = cat;
                break;
            }
        }

        return {
            amount,
            date: new Date(date).toISOString(), // Convert timestamp to ISO string
            description,
            type: isIncome ? 'income' : 'expense',
            originalBody: body,
            categoryName
        };
    },

    /**
     * Fetch and process SMS messages
     * @param {number} lastSyncDate - Timestamp to fetch messages after
     */
    syncSms: async (lastSyncDate = 0) => {
        const hasPermission = await SmsService.requestPermissions();
        if (!hasPermission) {
            throw new Error("SMS permission denied");
        }

        return new Promise((resolve, reject) => {
            const filter = {
                ...SMS_FILTER,
                minDate: lastSyncDate // Only fetch new messages
            };

            SmsAndroid.list(
                JSON.stringify(filter),
                (fail) => {
                    console.error("Failed to list SMS: ", fail);
                    reject(fail);
                },
                (count, smsList) => {
                    const messages = JSON.parse(smsList);
                    const transactions = [];

                    messages.forEach(msg => {
                        const parsed = SmsService.parseMessage(msg.body, msg.date);
                        if (parsed) {
                            transactions.push(parsed);
                        }
                    });

                    resolve(transactions);
                }
            );
        });
    }
};

export default SmsService;
