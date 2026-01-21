import { DataManager } from '../database/database';
import { format, getDate, getMonth, getYear, parseISO, setDate, isAfter, isSameDay, startOfDay, addMonths } from 'date-fns';

export const RecurringService = {
    checkAndProcessRules: async () => {
        try {
            const rules = await DataManager.getRecurringRules();
            const today = startOfDay(new Date());
            let processedCount = 0;

            for (const rule of rules) {
                try {
                    // Determine the last run date; safe check for invalid dates
                    let lastRun = null;
                    if (rule.last_run_date) {
                        const parsed = parseISO(rule.last_run_date);
                        if (!isNaN(parsed)) {
                            lastRun = startOfDay(parsed);
                        }
                    }

                    let nextDueDate;

                    if (!lastRun) {
                        // First run scenario: check if we passed the day_of_month in CURRENT month
                        const currentYear = getYear(today);
                        const currentMonth = getMonth(today);
                        const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

                        // Clamp day to valid range for the month
                        const day = Math.min(rule.day_of_month || 1, daysInMonth);

                        const thisMonthDue = new Date(currentYear, currentMonth, day);

                        if (isAfter(today, thisMonthDue) || isSameDay(today, thisMonthDue)) {
                            nextDueDate = thisMonthDue;
                        } else {
                            continue; // Not due yet for this first month
                        }
                    } else {
                        // Calculate next due date based on last run
                        const nextMonthDate = addMonths(lastRun, 1);
                        const nextYear = getYear(nextMonthDate);
                        const nextMonth = getMonth(nextMonthDate);
                        const daysInNextMonth = new Date(nextYear, nextMonth + 1, 0).getDate();

                        const targetDay = Math.min(rule.day_of_month || 1, daysInNextMonth);
                        nextDueDate = new Date(nextYear, nextMonth, targetDay);
                    }

                    // Process all backlog transactions up to (and including) today
                    // Safety limiter: protect against infinite loops (e.g. max 24 months backlog)
                    let safetyCounter = 0;
                    while ((isAfter(today, nextDueDate) || isSameDay(today, nextDueDate)) && safetyCounter < 24) {

                        await DataManager.addTransaction({
                            amount: rule.amount,
                            date: format(nextDueDate, 'yyyy-MM-dd'),
                            description: rule.description,
                            category_id: rule.category_id,
                            type: rule.type, // 'income' or 'expense'
                            image_uri: null
                        });

                        // Update database immediately to prevent double-processing on crash
                        await DataManager.updateRuleLastRun(rule.id, format(nextDueDate, 'yyyy-MM-dd'));
                        processedCount++;

                        // Advance to next iteration
                        lastRun = nextDueDate;
                        const nextMonthDate = addMonths(lastRun, 1);
                        const nextYear = getYear(nextMonthDate);
                        const nextMonth = getMonth(nextMonthDate);
                        const daysInNextMonth = new Date(nextYear, nextMonth + 1, 0).getDate();

                        const targetDay = Math.min(rule.day_of_month || 1, daysInNextMonth);
                        nextDueDate = new Date(nextYear, nextMonth, targetDay);

                        safetyCounter++;
                    }
                } catch (ruleError) {
                    console.error(`Skipping faulty rule ${rule.id}`, ruleError);
                }
            }

            return processedCount;
        } catch (error) {
            console.error("Error processing recurring rules:", error);
            return 0;
        }
    }
};
