import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, Alert } from 'react-native';
import { List, Divider, Button, TextInput, Dialog, Portal, Text, IconButton, useTheme, Card, ActivityIndicator, Switch } from 'react-native-paper';
import useStore from '../store/useStore';
import { SafeAreaView } from 'react-native-safe-area-context';
import { exportDataToCSV, exportDatabaseFile, importDatabaseFile } from '../services/exportService';
import { DataManager } from '../database/database';
import { AuthService } from '../services/AuthService';

const ICONS = ['food', 'car', 'home', 'cash', 'movie', 'shopping', 'medical-bag', 'school', 'airplane', 'gift', 'account', 'tag', 'bank'];
import { TouchableOpacity, Keyboard } from 'react-native';

const Settings = ({ navigation }) => {
    const { categories, updateCategory, deleteCategory, fetchData, clearAllData } = useStore();
    const theme = useTheme();
    const [visible, setVisible] = useState(false);
    const [selectedCat, setSelectedCat] = useState(null);

    // Edit Form State
    const [editName, setEditName] = useState('');
    const [editIcon, setEditIcon] = useState('');
    const [editBudget, setEditBudget] = useState('');

    const [isBioEnabled, setIsBioEnabled] = useState(false);

    useEffect(() => {
        const loadSettings = async () => {
            const bio = await DataManager.getSetting('biometric_enabled');
            setIsBioEnabled(bio === 'true');
        };
        loadSettings();
    }, []);

    const toggleBiometric = async (value) => {
        if (value) {
            const avail = await AuthService.hasHardware();
            if (!avail) {
                Alert.alert("Not Available", "Biometrics not supported or enrolled on this device.");
                return;
            }
        }
        await DataManager.setSetting('biometric_enabled', value);
        setIsBioEnabled(value);
    };

    const expenseCategories = categories.filter(c => c.type === 'expense');
    const incomeCategories = categories.filter(c => c.type === 'income');

    const handleSaveCategory = async () => {
        if (selectedCat && editName) {
            await updateCategory({
                id: selectedCat.id,
                name: editName,
                icon: editIcon,
                monthly_budget: parseFloat(editBudget) || 0
            });
            setVisible(false);
        }
    };

    const handleDeleteCategory = async () => {
        setVisible(false);
        Alert.alert(
            "Delete Category?",
            `Are you sure you want to delete "${selectedCat.name}"?\n\nAny transactions using this category will be marked as "Uncategorized", but NOT deleted.`,
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete",
                    style: 'destructive',
                    onPress: async () => {
                        await deleteCategory(selectedCat.id);
                    }
                }
            ]
        );
    };

    const openEditDialog = (cat) => {
        setSelectedCat(cat);
        setEditName(cat.name);
        setEditIcon(cat.icon);
        setEditBudget(cat.monthly_budget ? cat.monthly_budget.toString() : '');
        setVisible(true);
    };

    const renderCategoryItem = (cat) => (
        <View key={cat.id}>
            <List.Item
                title={cat.name}
                description={`${cat.type === 'income' ? 'Goal' : 'Budget'}: ₹${cat.monthly_budget || 0}`}
                titleStyle={{ fontWeight: '600', color: '#1F2937' }}
                descriptionStyle={{ color: '#6B7280' }}
                left={props => (
                    <View style={[styles.iconContainer, { backgroundColor: cat.type === 'income' ? theme.colors.primary + '20' : theme.colors.error + '20' }]}>
                        <List.Icon {...props} icon={cat.icon} color={cat.type === 'income' ? theme.colors.primary : theme.colors.error} />
                    </View>
                )}
                right={props => (
                    <IconButton
                        icon="pencil-outline"
                        size={20}
                        onPress={() => openEditDialog(cat)}
                        iconColor="#9CA3AF"
                    />
                )}
                onPress={() => openEditDialog(cat)}
                style={styles.listItem}
            />
            <Divider style={{ marginHorizontal: 16 }} />
        </View>
    );


    return (
        <SafeAreaView style={styles.safeArea} edges={['left', 'right', 'bottom']}>
            <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 120 }}>
                {/* Tools Section */}
                <View style={styles.section}>
                    <Text variant="titleSmall" style={styles.sectionTitle}>TOOLS & FEATURES</Text>
                    <Card style={styles.card}>
                        <List.Item
                            title="Savings Goals"
                            description="Track your dreams"
                            left={props => <View style={[styles.iconContainer, { backgroundColor: '#E0E7FF' }]}><List.Icon {...props} icon="flag-checkered" color={theme.colors.primary} /></View>}
                            right={props => <List.Icon {...props} icon="chevron-right" color="#D1D5DB" />}
                            onPress={() => navigation.navigate('Goals')}
                        />
                        <Divider style={{ marginLeft: 64 }} />
                        <List.Item
                            title="Recurring Payments"
                            description="Manage bills & subscriptions"
                            left={props => <View style={[styles.iconContainer, { backgroundColor: '#E0E7FF' }]}><List.Icon {...props} icon="calendar-clock" color={theme.colors.primary} /></View>}
                            right={props => <List.Icon {...props} icon="chevron-right" color="#D1D5DB" />}
                            onPress={() => navigation.navigate('RecurringRules')}
                        />
                    </Card>
                </View>

                {/* Expenses Section */}
                {expenseCategories.length > 0 && (
                    <View style={styles.section}>
                        <Text variant="titleSmall" style={styles.sectionTitle}>BUDGETS</Text>
                        <Card style={styles.card}>
                            {expenseCategories.map(renderCategoryItem)}
                        </Card>
                        <Text style={styles.helperText}>Tap a category to edit name, icon, or budget.</Text>
                    </View>
                )}

                {/* Security & Data */}
                <View style={styles.section}>
                    <Text variant="titleSmall" style={styles.sectionTitle}>DATA & SECURITY</Text>
                    <Card style={styles.card}>
                        <List.Item
                            title="Biometric Lock"
                            description="Secure app access"
                            left={props => <View style={[styles.iconContainer, { backgroundColor: '#E0E7FF' }]}><List.Icon {...props} icon="fingerprint" color={theme.colors.primary} /></View>}
                            right={props => <Switch value={isBioEnabled} onValueChange={toggleBiometric} color={theme.colors.primary} />}
                        />
                        <Divider style={{ marginLeft: 64 }} />
                        <List.Item
                            title="Export Data"
                            description="CSV Export"
                            left={props => <View style={[styles.iconContainer, { backgroundColor: '#F3F4F6' }]}><List.Icon {...props} icon="file-export" color="#4B5563" /></View>}
                            right={props => <List.Icon {...props} icon="chevron-right" color="#D1D5DB" />}
                            onPress={async () => {
                                try { await exportDataToCSV(); } catch (e) { Alert.alert("Export Failed", e.message); }
                            }}
                        />
                        <Divider style={{ marginLeft: 64 }} />
                        <List.Item
                            title="Database Backup"
                            description="Save full backup"
                            left={props => <View style={[styles.iconContainer, { backgroundColor: '#F3F4F6' }]}><List.Icon {...props} icon="database-export" color="#4B5563" /></View>}
                            right={props => <List.Icon {...props} icon="chevron-right" color="#D1D5DB" />}
                            onPress={async () => {
                                try { await exportDatabaseFile(); } catch (e) { Alert.alert("Backup Failed", e.message); }
                            }}
                        />
                        <Divider style={{ marginLeft: 64 }} />
                        <List.Item
                            title="Restore Backup"
                            description="Import database file"
                            left={props => <View style={[styles.iconContainer, { backgroundColor: '#F3F4F6' }]}><List.Icon {...props} icon="database-import" color="#4B5563" /></View>}
                            right={props => <List.Icon {...props} icon="chevron-right" color="#D1D5DB" />}
                            onPress={async () => {
                                try {
                                    const success = await importDatabaseFile();
                                    if (success) { await fetchData(); Alert.alert("Success", "Data restored successfully."); }
                                } catch (e) { Alert.alert("Import Failed", e.message); }
                            }}
                        />
                    </Card>
                </View>

                {/* Danger Zone */}
                <View style={styles.section}>
                    <Text variant="titleSmall" style={[styles.sectionTitle, { color: theme.colors.error }]}>DANGER ZONE</Text>
                    <Card style={[styles.card, { borderColor: theme.colors.error, borderWidth: 1 }]}>
                        <List.Item
                            title="Reset App"
                            description="Clear all data and start fresh"
                            titleStyle={{ color: theme.colors.error, fontWeight: '700' }}
                            left={props => <View style={[styles.iconContainer, { backgroundColor: '#FEE2E2' }]}><List.Icon {...props} icon="delete-forever" color={theme.colors.error} /></View>}
                            onPress={() => {
                                Alert.alert(
                                    "🚨 Reset App?",
                                    "This will delete ALL data (transactions, goals, settings) permanently. This action cannot be undone.",
                                    [
                                        { text: "Cancel", style: "cancel" },
                                        {
                                            text: "Reset Everything",
                                            style: 'destructive',
                                            onPress: async () => {
                                                const success = await clearAllData();
                                                if (success) {
                                                    Alert.alert("Reset Complete", "The app has been reset to factory settings.");
                                                    navigation.reset({ index: 0, routes: [{ name: 'Onboarding' }] });
                                                }
                                            }
                                        }
                                    ]
                                );
                            }}
                        />
                    </Card>
                </View>

                {/* Income Section */}
                {incomeCategories.length > 0 && (
                    <View style={styles.section}>
                        <Text variant="titleSmall" style={styles.sectionTitle}>INCOME GOALS</Text>
                        <Card style={styles.card}>
                            {incomeCategories.map(renderCategoryItem)}
                        </Card>
                    </View>
                )}

                <Portal>
                    <Dialog visible={visible} onDismiss={() => setVisible(false)} style={styles.dialog}>
                        <Dialog.Title style={styles.dialogTitle}>Manage Category</Dialog.Title>
                        <Dialog.ScrollArea>
                            <ScrollView contentContainerStyle={{ paddingHorizontal: 0, paddingVertical: 10 }}>
                                <TextInput
                                    label="Category Name"
                                    value={editName}
                                    onChangeText={setEditName}
                                    mode="outlined"
                                    style={styles.input}
                                />
                                <TextInput
                                    label={selectedCat?.type === 'income' ? "Monthly Goal (₹)" : "Monthly Limit (₹)"}
                                    value={editBudget}
                                    onChangeText={setEditBudget}
                                    keyboardType="numeric"
                                    mode="outlined"
                                    style={styles.input}
                                />
                                <Text style={{ marginBottom: 12, marginTop: 8, fontWeight: '600', color: '#6B7280' }}>Select Icon</Text>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                                    {ICONS.map(icon => (
                                        <TouchableOpacity key={icon} onPress={() => setEditIcon(icon)} style={{ marginRight: 16 }}>
                                            <View style={{
                                                width: 48, height: 48, borderRadius: 24,
                                                backgroundColor: editIcon === icon ? theme.colors.secondaryContainer : '#F3F4F6',
                                                justifyContent: 'center', alignItems: 'center',
                                                borderWidth: editIcon === icon ? 2 : 0, borderColor: theme.colors.primary
                                            }}>
                                                <List.Icon icon={icon} color={editIcon === icon ? theme.colors.primary : '#6B7280'} />
                                            </View>
                                        </TouchableOpacity>
                                    ))}
                                </ScrollView>
                            </ScrollView>
                        </Dialog.ScrollArea>
                        <Dialog.Actions style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 24, paddingBottom: 24 }}>
                            <Button onPress={handleDeleteCategory} textColor={theme.colors.error}>Delete</Button>
                            <View style={{ flexDirection: 'row' }}>
                                <Button onPress={() => setVisible(false)} style={{ marginRight: 8 }}>Cancel</Button>
                                <Button onPress={handleSaveCategory} mode="contained">Save</Button>
                            </View>
                        </Dialog.Actions>
                    </Dialog>
                </Portal>
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: '#FFFFFF' },
    container: { flex: 1, padding: 20 },
    section: { marginBottom: 32 },
    sectionTitle: { marginBottom: 12, fontWeight: '700', color: '#6B7280', letterSpacing: 1, fontSize: 12, marginLeft: 8 },

    card: { backgroundColor: 'white', borderRadius: 20, overflow: 'hidden', elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
    listItem: { paddingVertical: 12 },
    iconContainer: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginLeft: 8 },

    helperText: { fontSize: 12, color: '#9CA3AF', marginLeft: 12, marginTop: 8 },

    dialog: { borderRadius: 24, backgroundColor: 'white' },
    dialogTitle: { fontSize: 20, fontWeight: 'bold', textAlign: 'center' },
    input: { backgroundColor: 'white' }
});

export default Settings;
