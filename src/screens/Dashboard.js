import React, { useEffect, useMemo, useState } from 'react';
import { View, ScrollView, StyleSheet, Dimensions, RefreshControl, TouchableOpacity } from 'react-native';
import { Text, Card, useTheme, FAB, Avatar, Divider, TouchableRipple, Snackbar, Button } from 'react-native-paper';
import { PieChart } from 'react-native-chart-kit';
import { LinearGradient } from 'expo-linear-gradient';
import useStore from '../store/useStore';
import { DataManager } from '../database/database';
import Logo from '../components/Logo';
import { format, parseISO, addMonths, subMonths, isSameMonth } from 'date-fns';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

const screenWidth = Dimensions.get('window').width;

const Dashboard = ({ navigation }) => {
    const { stats, transactions, expenseStats, fetchData, isLoading, error, successMessage, resetMessages, currentDate, setCurrentDate, syncFromSms } = useStore();
    const theme = useTheme();
    const [notification, setNotification] = useState(null);

    useEffect(() => {
        // Initial fetch handled by navigation focus listener mostly, but good to have
        fetchData();
        // ... (Notification logic same)
        const checkNotification = async () => {
            const pending = await DataManager.getSetting('pending_notification');
            if (pending) {
                setNotification(pending);
                await DataManager.setSetting('pending_notification', '');
            }
        };
        checkNotification();

        const unsubscribe = navigation.addListener('focus', () => {
            fetchData();
            checkNotification();
        });
        return unsubscribe;
    }, [navigation]);

    const totalBalance = stats.totalBalance || 0;

    const chartData = useMemo(() => {
        if (!expenseStats || expenseStats.length === 0) {
            return [{ name: 'No Expenses', population: 1, color: '#F5F5F5', legendFontColor: '#AAA', legendFontSize: 12 }];
        }
        const colors = ['#F87171', '#34D399', '#FBBF24', '#818CF8', '#60A5FA', '#F472B6', '#A78BFA'];
        return expenseStats.map((item, index) => ({
            name: item.name && item.name.length > 10 ? item.name.substring(0, 10) + '..' : item.name || 'Other',
            population: item.total,
            color: colors[index % colors.length],
            legendFontColor: '#555',
            legendFontSize: 12,
        }));
    }, [expenseStats]);

    const recentTransactions = transactions.slice(0, 5);

    const changeMonth = (direction) => {
        const newDate = direction === 'next' ? addMonths(currentDate, 1) : subMonths(currentDate, 1);
        setCurrentDate(newDate);
    };

    return (
        <SafeAreaView style={styles.outerContainer} edges={['top', 'left', 'right']}>
            <ScrollView
                style={styles.container}
                refreshControl={<RefreshControl refreshing={isLoading} onRefresh={fetchData} colors={[theme.colors.primary]} />}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 120 }}
            >
                <View style={styles.headerContainer}>
                    <View>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                            <View style={{ marginRight: 12 }}>
                                <Logo size={42} />
                            </View>
                            <View>
                                <Text style={styles.header}>FinTrack</Text>
                                <Text style={styles.date}>{format(new Date(), 'EEEE, d MMMM')}</Text>
                            </View>
                        </View>
                    </View>
                    <View style={{ flexDirection: 'row' }}>
                        <TouchableRipple onPress={syncFromSms} borderless style={[styles.settingsBtn, { marginRight: 8 }]}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#E0E7FF', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20 }}>
                                <MaterialCommunityIcons name="message-text-outline" size={20} color="#4F46E5" style={{ marginRight: 4 }} />
                                <Text style={{ fontSize: 13, color: '#4F46E5', fontWeight: '600' }}>Sync SMS</Text>
                            </View>
                        </TouchableRipple>
                        <TouchableRipple onPress={() => navigation.navigate('Settings')} borderless style={styles.settingsBtn}>
                            <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#F3F4F6', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20 }}>
                                <MaterialCommunityIcons name="cog-outline" size={20} color="#6B7280" style={{ marginRight: 4 }} />
                                <Text style={{ fontSize: 13, color: '#6B7280', fontWeight: '600' }}>Settings</Text>
                            </View>
                        </TouchableRipple>
                    </View>
                </View>

                {/* Balance & Stats Card */}
                <LinearGradient
                    colors={['#4F46E5', '#7C3AED']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.mainCard}
                >
                    <View>
                        <Text style={styles.balanceLabel}>Total Balance</Text>
                        <Text style={styles.balanceText}>₹{totalBalance.toLocaleString()}</Text>
                    </View>

                    {/* Month Selector inside Card */}
                    <View style={styles.monthSelector}>
                        <TouchableOpacity onPress={() => changeMonth('prev')} style={styles.arrowBtn}>
                            <MaterialCommunityIcons name="chevron-left" size={24} color="rgba(255,255,255,0.8)" />
                        </TouchableOpacity>
                        <View style={styles.monthBadge}>
                            <MaterialCommunityIcons name="calendar-month" size={16} color="white" style={{ marginRight: 6 }} />
                            <Text style={styles.monthText}>{format(currentDate, 'MMMM yyyy')}</Text>
                        </View>
                        <TouchableOpacity onPress={() => changeMonth('next')} style={styles.arrowBtn} disabled={isSameMonth(currentDate, new Date()) && false} /* allow future if needed, usually limit to current */>
                            <MaterialCommunityIcons name="chevron-right" size={24} color="rgba(255,255,255,0.8)" />
                        </TouchableOpacity>
                    </View>

                    <View style={styles.statsContainer}>
                        <View style={styles.statItem}>
                            <View style={[styles.iconBox, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                                <MaterialCommunityIcons name="arrow-down-left" size={24} color="#A7F3D0" />
                            </View>
                            <View>
                                <Text style={styles.statLabel}>Income</Text>
                                <Text style={styles.statValue}>₹{stats.periodIncome?.toLocaleString() || 0}</Text>
                            </View>
                        </View>
                        <View style={styles.divider} />
                        <View style={styles.statItem}>
                            <View style={[styles.iconBox, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                                <MaterialCommunityIcons name="arrow-up-right" size={24} color="#FECACA" />
                            </View>
                            <View>
                                <Text style={styles.statLabel}>Expense</Text>
                                <Text style={styles.statValue}>₹{stats.periodExpense?.toLocaleString() || 0}</Text>
                            </View>
                        </View>
                    </View>
                </LinearGradient>

                {/* Expense Chart (Scoped to Month) */}
                {expenseStats && expenseStats.length > 0 ? (
                    <Card style={styles.chartCard}>
                        <Card.Content>
                            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                                <Text style={styles.sectionTitle}>Spending Breakdown</Text>
                                <Text style={{ fontSize: 12, color: '#9CA3AF', fontWeight: '600' }}>{format(currentDate, 'MMM yyyy')}</Text>
                            </View>
                            <PieChart
                                data={chartData}
                                width={screenWidth - 64}
                                height={200}
                                chartConfig={{
                                    color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
                                }}
                                accessor="population"
                                backgroundColor="transparent"
                                paddingLeft="0"
                                center={[10, 0]}
                                absolute
                            />
                        </Card.Content>
                    </Card>
                ) : (
                    <View style={{ alignItems: 'center', marginBottom: 24, padding: 20, backgroundColor: 'white', borderRadius: 24 }}>
                        <MaterialCommunityIcons name="chart-pie" size={48} color="#E5E7EB" style={{ marginBottom: 12 }} />
                        <Text style={{ color: '#9CA3AF' }}>No expenses for {format(currentDate, 'MMMM')}</Text>
                    </View>
                )}

                {/* Recent Transactions */}
                <View style={styles.recentSection}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Recent Activity</Text>
                        <TouchableOpacity onPress={() => navigation.navigate('History')}>
                            <Text style={{ color: '#4F46E5', fontWeight: '600', fontSize: 14 }}>See All</Text>
                        </TouchableOpacity>
                    </View>

                    {recentTransactions.length === 0 ? (
                        <View style={styles.emptyState}>
                            <MaterialCommunityIcons name="wallet-outline" size={64} color="#E5E7EB" style={{ marginBottom: 16 }} />
                            <Text style={{ color: '#6B7280', fontSize: 16, fontWeight: '500', marginBottom: 8 }}>Your timeline is empty</Text>
                            <Text style={{ color: '#9CA3AF', fontSize: 13, textAlign: 'center', marginBottom: 24, maxWidth: 200 }}>
                                Track your first income or expense to see your financial health.
                            </Text>
                            <Button
                                mode="contained"
                                onPress={() => navigation.navigate('AddTransaction')}
                                icon="plus"
                                style={{ backgroundColor: theme.colors.primary, borderRadius: 20 }}
                                contentStyle={{ paddingHorizontal: 16, paddingVertical: 4 }}
                            >
                                Add Transaction
                            </Button>
                        </View>
                    ) : (
                        recentTransactions.map((t) => (
                            <View key={t.id} style={styles.transactionItem}>
                                <View style={[
                                    styles.iconContainer,
                                    { backgroundColor: t.type === 'expense' ? '#FFEBEE' : '#E0F2F1' }
                                ]}>
                                    <Avatar.Icon
                                        size={36}
                                        icon={t.category_icon || 'cash'}
                                        color={t.type === 'expense' ? '#FF5252' : '#009688'}
                                        style={{ backgroundColor: 'transparent' }}
                                    />
                                </View>
                                <View style={{ flex: 1, marginLeft: 12 }}>
                                    <Text style={styles.itemTitle} numberOfLines={1}>{t.description || t.category_name}</Text>
                                    <Text style={styles.itemDate}>{format(parseISO(t.date), 'MMM dd, h:mm a')}</Text>
                                </View>
                                <Text style={[
                                    styles.itemAmount,
                                    { color: t.type === 'expense' ? '#FF5252' : '#009688' }
                                ]}>
                                    {t.type === 'expense' ? '-' : '+'}₹{t.amount}
                                </Text>
                            </View>
                        ))
                    )}
                </View>
            </ScrollView>

            <FAB
                icon="plus"
                style={styles.fab}
                color="white"
                onPress={() => navigation.navigate('AddTransaction')}
            />

            <Snackbar
                visible={!!error}
                onDismiss={resetMessages}
                duration={3000}
                style={{ backgroundColor: '#FF5252', marginBottom: 80 }}
            >
                {error}
            </Snackbar>

            <Snackbar
                visible={!!successMessage}
                onDismiss={resetMessages}
                duration={3000}
                style={{ backgroundColor: '#4CAF50', marginBottom: 80 }}
            >
                {successMessage}
            </Snackbar>

            <Snackbar
                visible={!!notification}
                onDismiss={() => setNotification(null)}
                duration={5000}
                style={{ backgroundColor: '#4F46E5', marginBottom: 80 }}
                action={{
                    label: 'View',
                    onPress: () => navigation.navigate('History'),
                }}
            >
                {notification}
            </Snackbar>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    outerContainer: { flex: 1, backgroundColor: '#F8F9FA' },
    container: { flex: 1, padding: 20 },

    headerContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, paddingVertical: 8 },
    header: { fontSize: 26, fontWeight: '800', color: '#1F2937', letterSpacing: -0.5 },
    date: { fontSize: 13, color: '#6B7280', textTransform: 'uppercase', letterSpacing: 0.5, fontWeight: '600', marginTop: 2 },
    settingsBtn: { borderRadius: 20 },

    mainCard: {
        borderRadius: 24,
        padding: 24,
        marginBottom: 24,
        elevation: 10,
        shadowColor: '#4F46E5',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.25,
        shadowRadius: 20,
    },
    balanceLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 13, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 1.5 },
    balanceText: { color: 'white', fontSize: 40, fontWeight: '800', marginVertical: 8, letterSpacing: -1 },

    monthSelector: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 20, alignSelf: 'flex-start', padding: 4, marginTop: 4 },
    monthBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12 },
    monthText: { color: 'white', fontWeight: '700', fontSize: 13 },
    arrowBtn: { padding: 4 },

    statsContainer: { flexDirection: 'row', marginTop: 24, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 20, padding: 8 },
    statItem: { flex: 1, flexDirection: 'row', alignItems: 'center', padding: 16 },
    iconBox: { width: 44, height: 44, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
    statLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 12, fontWeight: '700', textTransform: 'uppercase', marginBottom: 2 },
    statValue: { color: 'white', fontSize: 20, fontWeight: '800', letterSpacing: 0.5 },
    divider: { width: 1, backgroundColor: 'rgba(255,255,255,0.2)', marginVertical: 12 },

    chartCard: { borderRadius: 24, marginBottom: 24, backgroundColor: 'white', elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10 },

    sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, paddingHorizontal: 4 },
    sectionTitle: { fontSize: 18, fontWeight: '700', color: '#1F2937' },

    transactionItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'white', padding: 16, borderRadius: 20, marginBottom: 12, elevation: 2, shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 8 },
    iconContainer: { width: 48, height: 48, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
    itemTitle: { fontSize: 16, fontWeight: '600', color: '#1F2937' },
    itemDate: { fontSize: 12, color: '#9CA3AF', marginTop: 4 },
    itemAmount: { fontSize: 16, fontWeight: '700' },

    fab: {
        position: 'absolute',
        margin: 20,
        right: 0,
        bottom: 40,
        backgroundColor: '#111827', // Almost black
        borderRadius: 20,
        elevation: 6
    },
    emptyState: { alignItems: 'center', padding: 20 },
});

export default Dashboard;
