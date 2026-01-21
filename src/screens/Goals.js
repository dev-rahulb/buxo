import React, { useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { Text, FAB, Dialog, Portal, Button, TextInput, ProgressBar, Card, IconButton, useTheme, Switch, List, ActivityIndicator } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DataManager } from '../database/database';
import { format } from 'date-fns';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';

const Goals = ({ navigation }) => {
    const theme = useTheme();
    const [goals, setGoals] = useState([]);
    const [loading, setLoading] = useState(false);

    // Generic Goal Dialog (Create or Edit)
    const [dialogVisible, setDialogVisible] = useState(false);
    const [editMode, setEditMode] = useState(false);
    const [editId, setEditId] = useState(null);

    const [name, setName] = useState('');
    const [targetAmount, setTargetAmount] = useState('');
    const [deadline, setDeadline] = useState(null);
    const [datePickerVisible, setDatePickerVisible] = useState(false);

    // Contrib Dialog State... (unchanged)
    const [contribVisible, setContribVisible] = useState(false);
    const [selectedGoal, setSelectedGoal] = useState(null);
    const [contribAmount, setContribAmount] = useState('');
    const [deductFromBalance, setDeductFromBalance] = useState(true);

    const fetchGoals = async () => {
        setLoading(true);
        try {
            const g = await DataManager.getGoals();
            setGoals(g);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchGoals();
    }, []);

    const openAddDialog = () => {
        setEditMode(false);
        setEditId(null);
        setName('');
        setTargetAmount('');
        setDeadline(null);
        setDialogVisible(true);
    };

    const openEditDialog = (goal) => {
        setEditMode(true);
        setEditId(goal.id);
        setName(goal.name);
        setTargetAmount(goal.target_amount.toString());
        setDeadline(goal.deadline ? new Date(goal.deadline) : null);
        setDialogVisible(true);
    };

    const handleSaveGoal = async () => {
        if (!name || !name.trim()) {
            Alert.alert("🎯 Missing Information", "Please give your goal a name.");
            return;
        }
        if (!targetAmount || isNaN(parseFloat(targetAmount)) || parseFloat(targetAmount) <= 0) {
            Alert.alert("💰 Invalid Amount", "Please enter a valid target amount.");
            return;
        }

        try {
            if (editMode && editId) {
                // UPDATE
                await DataManager.updateGoal({
                    id: editId,
                    name,
                    target_amount: parseFloat(targetAmount),
                    deadline: deadline ? format(deadline, 'yyyy-MM-dd') : null,
                    icon: 'flag-checkered',
                    color: theme.colors.primary
                });
                Alert.alert("✅ Updated", "Goal details updated successfully.");
            } else {
                // CREATE
                await DataManager.addGoal({
                    name,
                    target_amount: parseFloat(targetAmount),
                    deadline: deadline ? format(deadline, 'yyyy-MM-dd') : null,
                    icon: 'flag-checkered',
                    color: theme.colors.primary
                });
                Alert.alert("🎉 Goal Created!", `Your goal "${name}" has been created. Start saving today!`);
            }

            setDialogVisible(false);
            fetchGoals();
        } catch (e) {
            Alert.alert("❌ Error", "Could not save goal.");
        }
    };

    const getGoalProgress = (goal) => {
        if (!goal || !goal.target_amount || goal.target_amount === 0) return 0;
        const p = (goal.current_amount || 0) / goal.target_amount;
        return p > 1 ? 1 : p;
    };

    const openContribute = (goal) => {
        setSelectedGoal(goal);
        setContribAmount('');
        setDeductFromBalance(true);
        setContribVisible(true);
    };

    const handleContribute = async () => {
        const amount = parseFloat(contribAmount);
        if (!amount || isNaN(amount) || amount <= 0) {
            Alert.alert("Invalid Amount", "Please enter a valid positive amount.");
            return;
        }

        try {
            const newAmount = (selectedGoal.current_amount || 0) + amount;
            await DataManager.updateGoalAmount(selectedGoal.id, newAmount);

            if (deductFromBalance) {
                await DataManager.addTransaction({
                    amount: amount,
                    date: format(new Date(), 'yyyy-MM-dd'),
                    description: `Savings for ${selectedGoal.name}`,
                    category_id: null,
                    type: 'expense',
                    image_uri: null
                });
            }

            setContribVisible(false);
            fetchGoals();
            Alert.alert("Saved!", `You are closer to your goal!`);
        } catch (e) {
            console.error(e);
            Alert.alert("Error", "Could not update savings.");
        }
    };

    const handleDeleteGoal = (id, name) => {
        Alert.alert(
            "Delete Goal",
            `Are you sure you want to delete "${name}"?`,
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            await DataManager.deleteGoal(id);
                            fetchGoals();
                        } catch (e) {
                            console.error(e);
                            Alert.alert("Error", "Could not delete goal");
                        }
                    }
                }
            ]
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
            <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 100 }}>
                {goals.length === 0 ? (
                    <View style={styles.emptyState}>
                        <View style={styles.emptyIconContainer}>
                            <MaterialCommunityIcons name="flag-variant" size={48} color={theme.colors.primary} />
                        </View>
                        <Text style={styles.emptyTitle}>No Goals Yet</Text>
                        <Text style={styles.emptyText}>Create a savings goal to start tracking your dreams!</Text>
                    </View>
                ) : (
                    goals.map((goal) => {
                        const progress = getGoalProgress(goal);
                        return (
                            <TouchableOpacity key={goal.id} activeOpacity={0.9} onPress={() => openContribute(goal)}>
                                <Card style={[styles.card, { shadowColor: goal.color || theme.colors.primary }]}>
                                    <View style={styles.cardHeader}>
                                        <View style={[styles.iconBox, { backgroundColor: (goal.color || theme.colors.primary) + '20' }]}>
                                            <MaterialCommunityIcons name={goal.icon || 'star'} size={24} color={goal.color || theme.colors.primary} />
                                        </View>
                                        <View style={{ flex: 1, marginLeft: 16 }}>
                                            <Text style={styles.goalName}>{goal.name}</Text>
                                            <Text style={styles.goalTarget}>Target: ₹{goal.target_amount.toLocaleString()}</Text>
                                        </View>
                                        <View style={{ flexDirection: 'row' }}>
                                            <IconButton icon="pencil-outline" size={20} iconColor="#9CA3AF" onPress={() => openEditDialog(goal)} />
                                            <IconButton icon="delete-outline" size={20} iconColor="#9CA3AF" onPress={() => handleDeleteGoal(goal.id, goal.name)} />
                                        </View>
                                    </View>

                                    <View style={styles.progressContainer}>
                                        <View style={styles.progressTextRow}>
                                            <Text style={styles.savedAmount}>₹{(goal.current_amount || 0).toLocaleString()}</Text>
                                            <Text style={styles.progressPercent}>{Math.round(progress * 100)}%</Text>
                                        </View>
                                        <ProgressBar progress={progress} color={goal.color || theme.colors.primary} style={styles.progressBar} />

                                        <Button
                                            mode="outlined"
                                            onPress={() => openContribute(goal)}
                                            style={{ marginTop: 16, borderColor: theme.colors.primary }}
                                            textColor={theme.colors.primary}
                                            icon="piggy-bank"
                                        >
                                            Add Savings
                                        </Button>
                                    </View>
                                </Card>
                            </TouchableOpacity>
                        );
                    })
                )}
            </ScrollView>

            <Portal>
                <Dialog visible={dialogVisible} onDismiss={() => setDialogVisible(false)} style={styles.dialog}>
                    <Dialog.Title style={styles.dialogTitle}>{editMode ? 'Edit Goal' : 'New Goal'}</Dialog.Title>
                    <Dialog.Content>
                        <TextInput
                            label="Goal Name"
                            value={name}
                            onChangeText={setName}
                            mode="outlined"
                            style={styles.input}
                        />
                        <TextInput
                            label="Target Amount (₹)"
                            value={targetAmount}
                            onChangeText={setTargetAmount}
                            keyboardType="numeric"
                            mode="outlined"
                            style={styles.input}
                        />
                        <TouchableOpacity onPress={() => setDatePickerVisible(true)}>
                            <TextInput
                                label="Deadline (Optional)"
                                value={deadline ? format(deadline, 'yyyy-MM-dd') : ''}
                                mode="outlined"
                                style={styles.input}
                                editable={false}
                                right={<TextInput.Icon icon="calendar" />}
                            />
                        </TouchableOpacity>
                    </Dialog.Content>
                    <Dialog.Actions style={{ paddingHorizontal: 24, paddingBottom: 24 }}>
                        <Button onPress={() => setDialogVisible(false)} style={{ marginRight: 8 }}>Cancel</Button>
                        <Button onPress={handleSaveGoal} mode="contained" loading={loading} disabled={loading}>
                            {editMode ? 'Update' : 'Create'}
                        </Button>
                    </Dialog.Actions>
                </Dialog>

                {datePickerVisible && (
                    <DateTimePicker
                        value={deadline || new Date()}
                        mode="date"
                        display="default"
                        onChange={(event, selectedDate) => {
                            setDatePickerVisible(false);
                            if (selectedDate) setDeadline(selectedDate);
                        }}
                    />
                )}

                {/* Contribute Dialog */}
                <Dialog visible={contribVisible} onDismiss={() => setContribVisible(false)} style={styles.dialog}>
                    <Dialog.Title style={styles.dialogTitle}>Add Savings</Dialog.Title>
                    <Dialog.Content>
                        <View style={{ alignItems: 'center', marginBottom: 20 }}>
                            <Text style={{ fontSize: 32, fontWeight: 'bold', color: theme.colors.primary }}>
                                ₹{contribAmount || '0'}
                            </Text>
                            <Text style={{ color: '#6B7280' }}>to {selectedGoal?.name}</Text>
                        </View>

                        <TextInput
                            placeholder="Amount"
                            value={contribAmount}
                            onChangeText={setContribAmount}
                            keyboardType="numeric"
                            style={styles.cleanInput}
                            autoFocus
                            underlineColor="transparent"
                            activeUnderlineColor="transparent"
                            contentStyle={{ textAlign: 'center' }}
                        />

                        <View style={styles.switchRow}>
                            <View style={{ flex: 1 }}>
                                <Text style={{ color: '#374151', fontWeight: '600' }}>Deduct from Balance</Text>
                                <Text style={{ color: '#9CA3AF', fontSize: 12, marginTop: 2 }}>This record will appear as an expense</Text>
                            </View>
                            <Switch value={deductFromBalance} onValueChange={setDeductFromBalance} color={theme.colors.primary} />
                        </View>
                    </Dialog.Content>
                    <Dialog.Actions style={{ paddingHorizontal: 24, paddingBottom: 24 }}>
                        <Button onPress={() => setContribVisible(false)} style={{ marginRight: 8 }}>Cancel</Button>
                        <Button onPress={handleContribute} mode="contained">Save</Button>
                    </Dialog.Actions>
                </Dialog>
            </Portal>

            <FAB
                style={[styles.fab, { backgroundColor: theme.colors.primary }]}
                icon="plus"
                color="white"
                label="New Goal"
                onPress={() => openAddDialog()}
            />
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFFFFF' },

    card: { marginBottom: 20, backgroundColor: 'white', elevation: 4, borderRadius: 24, shadowOpacity: 0.1, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
    cardHeader: { flexDirection: 'row', alignItems: 'center', padding: 20 },
    iconBox: { width: 48, height: 48, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
    goalName: { fontSize: 18, fontWeight: '700', color: '#1F2937' },
    goalTarget: { fontSize: 13, color: '#9CA3AF', marginTop: 2 },

    progressContainer: { paddingHorizontal: 24, paddingBottom: 24 },
    progressTextRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8, alignItems: 'center' },
    savedAmount: { fontSize: 16, fontWeight: '700', color: '#111827' },
    progressPercent: { fontSize: 12, fontWeight: '600', color: '#6B7280' },
    progressBar: { height: 8, borderRadius: 4, backgroundColor: '#F3F4F6' },

    emptyState: { alignItems: 'center', marginTop: 80 },
    emptyIconContainer: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#F3F4F6', justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
    emptyTitle: { fontSize: 20, fontWeight: 'bold', color: '#1F2937', marginBottom: 8 },
    emptyText: { color: '#6B7280', textAlign: 'center', maxWidth: 250 },

    fab: { position: 'absolute', margin: 24, right: 0, bottom: 0, borderRadius: 16 },

    dialog: { borderRadius: 24, backgroundColor: 'white' },
    dialogTitle: { fontSize: 20, fontWeight: 'bold', textAlign: 'center' },
    input: { marginBottom: 16, backgroundColor: 'white' },
    cleanInput: { fontSize: 24, fontWeight: 'bold', backgroundColor: '#F9FAFB', borderRadius: 12, marginBottom: 20, textAlign: 'center' },
    switchRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F9FAFB', padding: 16, borderRadius: 12 }
});

export default Goals;
