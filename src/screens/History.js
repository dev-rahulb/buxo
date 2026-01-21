import React, { useState, useMemo } from 'react';
import { View, StyleSheet, SectionList, LayoutAnimation, UIManager, Platform, Alert, Image, ScrollView } from 'react-native';
import { Searchbar, Text, Divider, IconButton, Card, Avatar, useTheme, Snackbar, TouchableRipple, Portal, Dialog, Button } from 'react-native-paper';
import useStore from '../store/useStore';
import { format, parseISO } from 'date-fns';
import { SafeAreaView } from 'react-native-safe-area-context';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
}

const History = () => {
    const { transactions, deleteTransaction, error, successMessage, resetMessages } = useStore();
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedTransaction, setSelectedTransaction] = useState(null);
    const [detailsVisible, setDetailsVisible] = useState(false);
    const theme = useTheme();

    const filteredTransactions = useMemo(() => {
        return transactions.filter(t =>
            t.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            t.category_name?.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [transactions, searchQuery]);

    const groupedTransactions = useMemo(() => {
        const groups = {};
        filteredTransactions.forEach(t => {
            try {
                const date = format(parseISO(t.date), 'yyyy-MM-dd');
                if (!groups[date]) groups[date] = [];
                groups[date].push(t);
            } catch (e) {
                console.warn("Invalid date", t.date);
            }
        });
        return Object.keys(groups).sort().reverse().map(date => ({
            title: date,
            data: groups[date]
        }));
    }, [filteredTransactions]);

    const handleDelete = (id) => {
        Alert.alert(
            "Delete Transaction",
            "Are you sure you want to delete this transaction?",
            [
                { text: "Cancel", style: "cancel" },
                {
                    text: "Delete",
                    onPress: async () => {
                        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                        await deleteTransaction(id);
                    },
                    style: "destructive"
                }
            ]
        );
    };

    const showDetails = (item) => {
        setSelectedTransaction(item);
        setDetailsVisible(true);
    };

    const renderItem = ({ item }) => (
        <Card style={styles.card}>
            <TouchableRipple onPress={() => showDetails(item)} style={{ borderRadius: 12 }} rippleColor="rgba(0,0,0,0.1)">
                <Card.Content style={styles.cardContent}>
                    <View style={styles.leftSection}>
                        <Avatar.Icon
                            size={40}
                            icon={item.category_icon || 'help-circle-outline'}
                            style={{ backgroundColor: item.type === 'expense' ? theme.colors.error + '20' : theme.colors.accent + '20' }}
                            color={item.type === 'expense' ? theme.colors.error : theme.colors.accent}
                        />
                        <View style={styles.textContainer}>
                            <Text style={styles.title} numberOfLines={1}>{item.description || item.category_name || 'Uncategorized'}</Text>
                            <Text style={styles.subtitle}>
                                {format(parseISO(item.date), 'hh:mm a')} • {item.category_name || 'Uncategorized'}
                                {item.image_uri && <Text style={{ color: theme.colors.primary, fontWeight: 'bold' }}> • 📎</Text>}
                            </Text>
                        </View>
                    </View>
                    <View style={styles.rightSection}>
                        <Text style={[styles.amount, { color: item.type === 'expense' ? theme.colors.error : theme.colors.accent }]}>
                            {item.type === 'expense' ? '-' : '+'}₹{item.amount}
                        </Text>
                        <IconButton icon="delete-outline" size={20} iconColor="#999" onPress={() => handleDelete(item.id)} />
                    </View>
                </Card.Content>
            </TouchableRipple>
        </Card>
    );

    const renderSectionHeader = ({ section: { title } }) => (
        <View style={styles.dateHeader}>
            <Text style={styles.dateHeaderText}>{format(parseISO(title), 'MMM dd, yyyy')}</Text>
            <Divider style={{ flex: 1, marginLeft: 10, marginTop: 2, backgroundColor: '#E0E0E0' }} />
        </View>
    );

    return (
        <SafeAreaView style={styles.container} edges={['left', 'right', 'bottom']}>
            <View style={styles.headerContainer}>
                <Searchbar
                    placeholder="Search transactions..."
                    onChangeText={setSearchQuery}
                    value={searchQuery}
                    style={styles.searchBar}
                    inputStyle={{ fontSize: 14 }}
                    elevation={1}
                />
            </View>

            {groupedTransactions.length === 0 ? (
                <View style={styles.emptyState}>
                    <Avatar.Icon size={80} icon="magnify-remove-outline" style={{ backgroundColor: '#F5F5F5', marginBottom: 20 }} color="#BDBDBD" />
                    <Text style={{ color: '#888', fontSize: 18, fontWeight: '600' }}>No transactions found</Text>
                    <Text style={{ color: '#AAA', fontSize: 14, marginTop: 5 }}>Try adding a new expense</Text>
                </View>
            ) : (
                <SectionList
                    sections={groupedTransactions}
                    keyExtractor={(item) => item.id.toString()}
                    contentContainerStyle={{ paddingBottom: 120, paddingHorizontal: 16 }}
                    renderItem={renderItem}
                    renderSectionHeader={renderSectionHeader}
                    stickySectionHeadersEnabled={false}
                    initialNumToRender={10}
                    maxToRenderPerBatch={10}
                    windowSize={5}
                />
            )}

            <Portal>
                <Dialog visible={detailsVisible} onDismiss={() => setDetailsVisible(false)} style={{ borderRadius: 16 }}>
                    <Dialog.Title>Transaction Details</Dialog.Title>
                    <Dialog.ScrollArea>
                        <ScrollView contentContainerStyle={{ paddingVertical: 10 }}>
                            {selectedTransaction && (
                                <>
                                    <View style={{ alignItems: 'center', marginBottom: 20 }}>
                                        <Avatar.Icon
                                            icon={selectedTransaction.category_icon || 'cash'}
                                            size={60}
                                            style={{ backgroundColor: selectedTransaction.type === 'expense' ? theme.colors.error + '20' : theme.colors.accent + '20', marginBottom: 10 }}
                                            color={selectedTransaction.type === 'expense' ? theme.colors.error : theme.colors.accent}
                                        />
                                        <Text variant="headlineMedium" style={{ fontWeight: 'bold', color: selectedTransaction.type === 'expense' ? theme.colors.error : theme.colors.accent }}>
                                            {selectedTransaction.type === 'expense' ? '-' : '+'}₹{selectedTransaction.amount}
                                        </Text>
                                        <Text variant="titleMedium">{selectedTransaction.category_name}</Text>
                                        <Text variant="bodySmall" style={{ color: '#888' }}>{format(parseISO(selectedTransaction.date), 'EEEE, MMM dd, yyyy • hh:mm a')}</Text>
                                    </View>

                                    <Divider style={{ marginBottom: 16 }} />

                                    {selectedTransaction.description ? (
                                        <View style={{ marginBottom: 16 }}>
                                            <Text variant="labelMedium" style={{ color: '#888' }}>Note</Text>
                                            <Text variant="bodyLarge">{selectedTransaction.description}</Text>
                                        </View>
                                    ) : null}

                                    {selectedTransaction.image_uri && (
                                        <View>
                                            <Text variant="labelMedium" style={{ color: '#888', marginBottom: 8 }}>Receipt</Text>
                                            <Image
                                                source={{ uri: selectedTransaction.image_uri }}
                                                style={{ width: '100%', height: 300, borderRadius: 12, resizeMode: 'contain', backgroundColor: '#F0F0F0' }}
                                            />
                                        </View>
                                    )}
                                </>
                            )}
                        </ScrollView>
                    </Dialog.ScrollArea>
                    <Dialog.Actions>
                        <Button onPress={() => setDetailsVisible(false)}>Close</Button>
                    </Dialog.Actions>
                </Dialog>
            </Portal>

            <Snackbar
                visible={!!error}
                onDismiss={resetMessages}
                duration={3000}
                style={{ backgroundColor: theme.colors.error }}
            >
                {error}
            </Snackbar>

            <Snackbar
                visible={!!successMessage}
                onDismiss={resetMessages}
                duration={3000}
                style={{ backgroundColor: '#4CAF50' }}
            >
                {successMessage}
            </Snackbar>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#FFFFFF' },
    headerContainer: { paddingHorizontal: 16, paddingVertical: 12, backgroundColor: 'white', borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
    searchBar: { borderRadius: 16, backgroundColor: '#F3F4F6', height: 48, elevation: 0 },

    dateHeader: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, backgroundColor: '#FFFFFF' },
    dateHeaderText: { fontWeight: '700', color: '#9CA3AF', fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5 },

    card: { borderRadius: 20, backgroundColor: 'white', elevation: 2, marginBottom: 12, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
    cardContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, paddingHorizontal: 16 },
    leftSection: { flexDirection: 'row', alignItems: 'center', flex: 1 },
    textContainer: { marginLeft: 16, flex: 1 },
    title: { fontWeight: '600', fontSize: 16, color: '#1F2937' },
    subtitle: { fontSize: 13, color: '#6B7280', marginTop: 4 },
    rightSection: { flexDirection: 'row', alignItems: 'center' },
    amount: { fontWeight: '700', fontSize: 16, marginRight: 0 },

    emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: -50 },
});

export default History;
