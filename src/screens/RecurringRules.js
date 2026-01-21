import React, { useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet, Alert, TouchableOpacity } from 'react-native';
import { Text, List, FAB, Dialog, Portal, Button, TextInput, SegmentedButtons, useTheme, Card, IconButton } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DataManager } from '../database/database';
import useStore from '../store/useStore';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const RecurringRules = ({ navigation }) => {
    const theme = useTheme();
    const { categories } = useStore();
    const [rules, setRules] = useState([]);
    const [loading, setLoading] = useState(false);

    // Dialog State
    const [visible, setVisible] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [editId, setEditId] = useState(null);

    const [description, setDescription] = useState('');
    const [amount, setAmount] = useState('');
    const [dayOfMonth, setDayOfMonth] = useState('1');
    const [type, setType] = useState('expense');
    const [categoryId, setCategoryId] = useState(null);

    // Initial Fetch
    const fetchRules = async () => {
        setLoading(true);
        try {
            const r = await DataManager.getRecurringRules();
            setRules(r);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRules();
    }, []);

    const openAddDialog = () => {
        setEditMode(false);
        setEditId(null);
        resetForm();
        setVisible(true);
    };

    const openEditDialog = (rule) => {
        setEditMode(true);
        setEditId(rule.id);
        setDescription(rule.description);
        setAmount(rule.amount.toString());
        setDayOfMonth(rule.day_of_month.toString());
        setType(rule.type);
        setCategoryId(rule.category_id);
        setVisible(true);
    };

    const handleSave = async () => {
        // Specific validation
        if (!description || !description.trim()) {
            Alert.alert("📝 Missing Name", "Please give this recurring payment a name (e.g., 'Netflix Subscription', 'Rent')");
            return;
        }
        if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
            Alert.alert("💰 Invalid Amount", "Please enter the payment amount (must be greater than 0)");
            return;
        }
        if (!dayOfMonth || isNaN(parseInt(dayOfMonth)) || parseInt(dayOfMonth) < 1 || parseInt(dayOfMonth) > 28) {
            Alert.alert("📅 Invalid Day", "Please enter a day between 1 and 28 (we use 28 to ensure it works for all months)");
            return;
        }

        try {
            const payload = {
                description,
                amount: parseFloat(amount),
                type,
                frequency: 'monthly', // Fixed for now
                day_of_month: parseInt(dayOfMonth),
                category_id: categoryId || (categories.find(c => c.type === type)?.id)
            };

            if (editMode && editId) {
                await DataManager.updateRecurringRule({ ...payload, id: editId });
                Alert.alert("✅ Updated", "Recurring payment updated successfully.");
            } else {
                await DataManager.addRecurringRule(payload);
                Alert.alert("✅ Success!", `Your recurring ${type === 'expense' ? 'payment' : 'income'} has been set up.`);
            }

            setVisible(false);
            resetForm();
            fetchRules();
        } catch (e) {
            Alert.alert("❌ Error", "We couldn't save this recurring payment. Please try again.");
        }
    };

    // ... handleDelete unchanged

    const resetForm = () => {
        setDescription('');
        setAmount('');
        setDayOfMonth('1');
        setType('expense');
        setCategoryId(null);
    };

    const relevantCategories = categories.filter(c => c.type === type);

    return (
        <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
            <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 100 }}>
                {rules.length === 0 ? (
                    <View style={styles.emptyState}>
                        <View style={styles.emptyIconContainer}>
                            <MaterialCommunityIcons name="update" size={48} color={theme.colors.primary} />
                        </View>
                        <Text style={styles.emptyTitle}>No Recurring Payments</Text>
                        <Text style={styles.emptyText}>Set up automatic tracking for subscriptions, bills, and regular income.</Text>
                    </View>
                ) : (
                    rules.map((rule) => (
                        <Card key={rule.id} style={styles.card}>
                            <View style={styles.cardContent}>
                                <View style={[
                                    styles.iconBox,
                                    { backgroundColor: rule.type === 'expense' ? theme.colors.error + '20' : theme.colors.primary + '20' }
                                ]}>
                                    <MaterialCommunityIcons
                                        name={rule.type === 'expense' ? 'arrow-bottom-left' : 'arrow-top-right'}
                                        size={24}
                                        color={rule.type === 'expense' ? theme.colors.error : theme.colors.primary}
                                    />
                                </View>
                                <View style={{ flex: 1, marginHorizontal: 16 }}>
                                    <Text style={styles.ruleName}>{rule.description}</Text>
                                    <Text style={styles.ruleDetails}>
                                        {rule.frequency} • Day {rule.day_of_month}
                                        {rule.category_name && ` • ${rule.category_name}`}
                                    </Text>
                                </View>
                                <View style={{ alignItems: 'flex-end' }}>
                                    <Text style={[styles.amount, { color: rule.type === 'expense' ? theme.colors.error : theme.colors.primary }]}>
                                        {rule.type === 'expense' ? '-' : '+'}₹{rule.amount}
                                    </Text>
                                    <View style={{ flexDirection: 'row' }}>
                                        <TouchableOpacity onPress={() => openEditDialog(rule)} style={{ marginRight: 8 }}>
                                            <MaterialCommunityIcons name="pencil-outline" size={20} color="#9CA3AF" style={{ marginTop: 8 }} />
                                        </TouchableOpacity>
                                        <TouchableOpacity onPress={() => handleDelete(rule.id, rule.description)}>
                                            <MaterialCommunityIcons name="delete-outline" size={20} color="#9CA3AF" style={{ marginTop: 8 }} />
                                        </TouchableOpacity>
                                    </View>
                                </View>
                            </View>
                        </Card>
                    ))
                )}
            </ScrollView>

            <Portal>
                <Dialog visible={visible} onDismiss={() => setVisible(false)} style={styles.dialog}>
                    <Dialog.Title style={styles.dialogTitle}>{editMode ? 'Edit Rule' : 'New Recurring Payment'}</Dialog.Title>
                    <Dialog.Content>
                        {/* Content form fields unchanged */}
                        <View style={{ marginBottom: 20 }}>
                            <SegmentedButtons
                                value={type}
                                onValueChange={setType}
                                buttons={[
                                    { value: 'expense', label: 'Expense' },
                                    { value: 'income', label: 'Income' },
                                ]}
                                theme={{ colors: { secondaryContainer: type === 'expense' ? theme.colors.error + '20' : theme.colors.primary + '20', onSecondaryContainer: type === 'expense' ? theme.colors.error : theme.colors.primary } }}
                            />
                        </View>
                        <TextInput
                            label="Name (e.g., Netflix, Rent, Salary)"
                            value={description}
                            onChangeText={setDescription}
                            mode="outlined"
                            style={styles.input}
                        />
                        <View style={{ flexDirection: 'row', gap: 12 }}>
                            <TextInput
                                label="Amount"
                                value={amount}
                                onChangeText={setAmount}
                                keyboardType="numeric"
                                mode="outlined"
                                style={[styles.input, { flex: 1 }]}
                            />
                            <TextInput
                                label="Day (1-28)"
                                value={dayOfMonth}
                                onChangeText={setDayOfMonth}
                                keyboardType="numeric"
                                mode="outlined"
                                style={[styles.input, { flex: 1 }]}
                                placeholder="15"
                            />
                        </View>

                        <Text style={styles.label}>Select Category</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
                            {relevantCategories.map(cat => (
                                <TouchableOpacity
                                    key={cat.id}
                                    style={[
                                        styles.catChip,
                                        categoryId === cat.id && { backgroundColor: theme.colors.primary }
                                    ]}
                                    onPress={() => setCategoryId(cat.id)}
                                >
                                    <Text style={[
                                        styles.catText,
                                        categoryId === cat.id && { color: 'white', fontWeight: 'bold' }
                                    ]}>{cat.name}</Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </Dialog.Content>
                    <Dialog.Actions style={{ paddingHorizontal: 24, paddingBottom: 24 }}>
                        <Button onPress={() => setVisible(false)} style={{ marginRight: 8 }}>Cancel</Button>
                        <Button onPress={handleSave} mode="contained">{editMode ? 'Update' : 'Create'}</Button>
                    </Dialog.Actions>
                </Dialog>
            </Portal>

            <FAB
                style={[styles.fab, { backgroundColor: theme.colors.primary }]}
                icon="plus"
                color="white"
                label="New Payment"
                onPress={openAddDialog}
            />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFFFFF' },

    card: { marginBottom: 12, backgroundColor: 'white', elevation: 2, borderRadius: 20 },
    cardContent: { flexDirection: 'row', alignItems: 'center', padding: 16 },
    iconBox: { width: 44, height: 44, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
    ruleName: { fontSize: 16, fontWeight: '600', color: '#1F2937' },
    ruleDetails: { fontSize: 13, color: '#6B7280', marginTop: 2 },
    amount: { fontSize: 16, fontWeight: '700' },

    emptyState: { alignItems: 'center', marginTop: 80 },
    emptyIconContainer: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#F3F4F6', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
    emptyTitle: { fontSize: 20, fontWeight: 'bold', color: '#1F2937', marginBottom: 8 },
    emptyText: { color: '#6B7280', textAlign: 'center', maxWidth: 250 },

    fab: { position: 'absolute', margin: 24, right: 0, bottom: 0, borderRadius: 16 },

    dialog: { borderRadius: 24, backgroundColor: 'white' },
    dialogTitle: { fontSize: 20, fontWeight: 'bold', textAlign: 'center' },
    input: { marginBottom: 16, backgroundColor: 'white' },
    label: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 12 },
    catScroll: { flexDirection: 'row' },
    catChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#F3F4F6', marginRight: 8 },
    catText: { fontSize: 13, color: '#4B5563' }
});

export default RecurringRules;
