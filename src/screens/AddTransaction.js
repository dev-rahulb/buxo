import React, { useState, useMemo } from 'react';
import { View, StyleSheet, ScrollView, Platform, KeyboardAvoidingView, TouchableWithoutFeedback, Keyboard, TouchableOpacity, Vibration } from 'react-native';
import { TextInput, Button, SegmentedButtons, Text, List, Portal, Modal, Card, useTheme, Avatar, Snackbar, IconButton, TouchableRipple, Divider } from 'react-native-paper';
import DateTimePicker from '@react-native-community/datetimepicker';
import useStore from '../store/useStore';
import { format, subDays } from 'date-fns';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { MaterialCommunityIcons } from '@expo/vector-icons';

const ICONS = ['food', 'car', 'home', 'cash', 'movie', 'shopping', 'medical-bag', 'school', 'airplane', 'gift', 'account'];

const AddTransaction = ({ navigation }) => {
    const { categories, addTransaction, addCategory, error, resetMessages, isLoading } = useStore();
    const theme = useTheme();

    const [amount, setAmount] = useState('');
    const [description, setDescription] = useState('');
    const [type, setType] = useState('expense');
    const [categoryId, setCategoryId] = useState(null);
    const [showCategoryModal, setShowCategoryModal] = useState(false);
    const [localError, setLocalError] = useState(null);

    // New Category State
    const [isAddingCategory, setIsAddingCategory] = useState(false);
    const [newCatName, setNewCatName] = useState('');
    const [newCatIcon, setNewCatIcon] = useState('tag');

    // Image State
    const [imageUri, setImageUri] = useState(null);

    // Date Picker State
    const [date, setDate] = useState(new Date());
    const [showDatePicker, setShowDatePicker] = useState(false);

    const filteredCategories = useMemo(() => categories.filter(c => c.type === type), [categories, type]);

    // Top 5 categories for quick access
    const topCategories = filteredCategories.slice(0, 5);

    const handleSubmit = async () => {
        setLocalError(null);

        // Specific, helpful validation messages
        if (!amount) {
            setLocalError('💰 Please enter an amount');
            return;
        }

        if (isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
            setLocalError('💰 Please enter a valid amount (numbers only, greater than 0)');
            return;
        }

        if (!categoryId) {
            setLocalError('🏷️ Please select a category for this transaction');
            return;
        }

        const success = await addTransaction({
            amount: parseFloat(amount),
            date: date.toISOString(),
            description,
            category_id: categoryId,
            type,
            image_uri: imageUri
        });

        if (success) {
            // Success feedback is now handled by the store's successMessage
            // Navigate back after a brief moment so user sees the success message
            setTimeout(() => navigation.goBack(), 500);
        }
    };

    const handleCreateCategory = async () => {
        if (!newCatName.trim()) {
            return;
        }
        const success = await addCategory({
            name: newCatName,
            icon: newCatIcon,
            type: type,
            monthly_budget: 0
        });

        if (success) {
            setIsAddingCategory(false);
            setNewCatName('');
            setNewCatIcon('tag');
        }
    };

    const onChangeDate = (event, selectedDate) => {
        const currentDate = selectedDate || date;
        setShowDatePicker(false);
        setDate(currentDate);
    };

    const pickImage = async () => {
        // Alert.alert doesn't support async/await callbacks directly in a nice way, so we just trigger functions
        // But we want to show options.
        // Simple 2-button choice or action sheet. React Native Alert is fine.
        // Using "Alert" from react-native, already imported in other files but checked imports here... 
        // Need to import Alert from 'react-native'
        const { Alert } = require('react-native');
        Alert.alert(
            "Add Receipt",
            "Choose source",
            [
                { text: "Camera", onPress: launchCamera },
                { text: "Gallery", onPress: launchGallery },
                { text: "Cancel", style: "cancel" }
            ]
        );
    };

    const launchCamera = async () => {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (permission.granted === false) {
            alert("Camera permission is required!");
            return;
        }
        let result = await ImagePicker.launchCameraAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: false,
            quality: 0.5,
        });
        processImageResult(result);
    };

    const launchGallery = async () => {
        let result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: false,
            quality: 0.5,
        });
        processImageResult(result);
    };

    const processImageResult = async (result) => {
        if (!result.canceled) {
            const uri = result.assets[0].uri;
            try {
                const fileName = uri.split('/').pop();
                const newPath = FileSystem.documentDirectory + fileName;
                await FileSystem.copyAsync({ from: uri, to: newPath });
                setImageUri(newPath);
            } catch (e) {
                console.log("Error saving image", e);
                setImageUri(uri); // Fallback
            }
        }
    };

    const renderQuickCategories = () => (
        <View style={styles.categorySection}>
            <Text style={styles.sectionLabel}>Select Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickCatContainer}>
                {topCategories.map(cat => {
                    const isSelected = categoryId === cat.id;
                    const catColor = type === 'income' ? theme.colors.primary : theme.colors.error;
                    return (
                        <TouchableOpacity
                            key={cat.id}
                            onPress={() => {
                                setCategoryId(cat.id);
                                Keyboard.dismiss();
                                Vibration.vibrate(10);
                            }}
                            style={{ alignItems: 'center', marginRight: 20 }}
                        >

                            <View style={[
                                styles.catCircle,
                                {
                                    backgroundColor: isSelected ? catColor : '#F3F4F6',
                                    borderColor: isSelected ? catColor : 'transparent',
                                }
                            ]}>
                                <Avatar.Icon
                                    icon={cat.icon}
                                    size={32}
                                    color={isSelected ? 'white' : '#6B7280'}
                                    style={{ backgroundColor: 'transparent' }}
                                />
                            </View>
                            <Text style={[styles.catLabel, isSelected && { color: catColor, fontWeight: '700' }]} numberOfLines={1}>
                                {cat.name}
                            </Text>
                        </TouchableOpacity>
                    );
                })}
                <TouchableOpacity onPress={() => setShowCategoryModal(true)} style={{ alignItems: 'center' }}>
                    <View style={[styles.catCircle, { backgroundColor: '#F3F4F6', borderWidth: 1, borderColor: '#E5E7EB', borderStyle: 'dashed' }]}>
                        <Avatar.Icon icon="dots-horizontal" size={32} color="#6B7280" style={{ backgroundColor: 'transparent' }} />
                    </View>
                    <Text style={styles.catLabel}>More</Text>
                </TouchableOpacity>
            </ScrollView>
        </View>
    );

    return (
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                <View style={{ flex: 1 }}>
                    <View style={styles.header}>
                        <IconButton icon="close" size={28} onPress={() => navigation.goBack()} />
                        <Text style={styles.headerTitle}>New Transaction</Text>
                        <View style={{ width: 48 }} />
                    </View>

                    <ScrollView contentContainerStyle={styles.container}>

                        {/* Type Toggle */}
                        <View style={styles.toggleContainer}>
                            <SegmentedButtons
                                value={type}
                                onValueChange={(val) => {
                                    setType(val);
                                    setCategoryId(null);
                                }}
                                buttons={[
                                    { value: 'expense', label: 'Expense', style: styles.segmentBtn },
                                    { value: 'income', label: 'Income', style: styles.segmentBtn },
                                ]}
                                density="medium"
                                style={styles.segmentedBtn}
                                theme={{ colors: { secondaryContainer: type === 'expense' ? theme.colors.error + '20' : theme.colors.primary + '20', onSecondaryContainer: type === 'expense' ? theme.colors.error : theme.colors.primary } }}
                            />
                        </View>

                        {/* Amount Input */}
                        <View style={styles.amountContainer}>
                            <Text style={[styles.currencySymbol, { color: type === 'income' ? theme.colors.primary : theme.colors.error }]}>₹</Text>
                            <TextInput
                                value={amount}
                                onChangeText={setAmount}
                                keyboardType="numeric"
                                style={[styles.amountInput, { color: type === 'income' ? theme.colors.primary : theme.colors.error }]}
                                placeholder="0"
                                placeholderTextColor="#E5E7EB"
                                underlineColor="transparent"
                                activeUnderlineColor="transparent"
                                autoFocus
                                selectionColor={type === 'income' ? theme.colors.primary : theme.colors.error}
                            />
                        </View>

                        {/* Categories */}
                        {renderQuickCategories()}

                        {/* Details Card */}
                        <View style={styles.detailsContainer}>
                            <View style={styles.inputRow}>
                                <MaterialCommunityIcons name="calendar" size={24} color="#9CA3AF" style={styles.inputIcon} />
                                <TouchableOpacity onPress={() => setShowDatePicker(true)} style={styles.dateSelector}>
                                    <Text style={styles.dateText}>{format(date, 'EEEE, MMM dd, yyyy')}</Text>
                                    <View style={[styles.dateBadge, date.toDateString() === new Date().toDateString() ? {} : { backgroundColor: 'transparent' }]}>
                                        <Text style={[styles.dateBadgeText, date.toDateString() === new Date().toDateString() ? {} : { color: 'transparent' }]}>TODAY</Text>
                                    </View>
                                </TouchableOpacity>
                            </View>

                            <Divider style={styles.divider} />

                            <View style={styles.inputRow}>
                                <MaterialCommunityIcons name="text" size={24} color="#9CA3AF" style={styles.inputIcon} />
                                <TextInput
                                    placeholder="Write a note..."
                                    value={description}
                                    onChangeText={setDescription}
                                    style={styles.inlineInput}
                                    mode="flat"
                                    underlineColor="transparent"
                                    activeUnderlineColor="transparent"
                                    placeholderTextColor="#9CA3AF"
                                />
                            </View>

                            <Divider style={styles.divider} />

                            <TouchableOpacity onPress={pickImage} style={styles.attachRow}>
                                <MaterialCommunityIcons name={imageUri ? "check-circle" : "camera"} size={24} color={imageUri ? theme.colors.primary : "#9CA3AF"} style={styles.inputIcon} />
                                <View style={{ flex: 1 }}>
                                    <Text style={[styles.attachText, imageUri && { color: theme.colors.primary, fontWeight: '600' }]}>
                                        {imageUri ? 'Receipt Attached' : 'Add Receipt'}
                                    </Text>
                                </View>
                                {imageUri && (
                                    <IconButton icon="close-circle" size={20} onPress={() => setImageUri(null)} />
                                )}
                            </TouchableOpacity>
                        </View>

                        {showDatePicker && (
                            <DateTimePicker
                                testID="dateTimePicker"
                                value={date}
                                mode="date"
                                display="default"
                                onChange={onChangeDate}
                            />
                        )}

                    </ScrollView>

                    {/* Footer */}
                    <View style={styles.footer}>
                        <Button
                            mode="contained"
                            onPress={handleSubmit}
                            loading={isLoading}
                            disabled={isLoading}
                            style={[styles.saveBtn, { backgroundColor: type === 'expense' ? theme.colors.error : theme.colors.primary }]}
                            contentStyle={{ height: 56 }}
                            labelStyle={{ fontSize: 18, fontWeight: 'bold' }}
                        >
                            Save Transaction
                        </Button>
                    </View>

                    {/* Category Modal */}
                    <Portal>
                        <Modal
                            visible={showCategoryModal}
                            onDismiss={() => { setShowCategoryModal(false); setIsAddingCategory(false); }}
                            contentContainerStyle={styles.modal}
                        >
                            {!isAddingCategory ? (
                                <>
                                    <View style={styles.modalHeader}>
                                        <Text style={styles.modalTitle}>Select Category</Text>
                                        <Button mode="text" onPress={() => setIsAddingCategory(true)}>+ New</Button>
                                    </View>
                                    <ScrollView style={{ maxHeight: 400 }}>
                                        <View style={styles.gridContainer}>
                                            {filteredCategories.map((cat) => (
                                                <TouchableOpacity
                                                    key={cat.id}
                                                    style={styles.gridItem}
                                                    onPress={() => {
                                                        setCategoryId(cat.id);
                                                        setShowCategoryModal(false);
                                                    }}
                                                >
                                                    <Avatar.Icon icon={cat.icon} size={48} style={{ backgroundColor: '#F3F4F6' }} color="#4B5563" />
                                                    <Text style={styles.gridLabel} numberOfLines={1}>{cat.name}</Text>
                                                </TouchableOpacity>
                                            ))}
                                        </View>
                                    </ScrollView>
                                </>
                            ) : (
                                <View>
                                    <Text style={styles.modalTitle}>New Category</Text>
                                    <TextInput
                                        label="Name"
                                        value={newCatName}
                                        onChangeText={setNewCatName}
                                        mode="outlined"
                                        style={{ marginBottom: 20, backgroundColor: 'white' }}
                                    />
                                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 24 }}>
                                        {ICONS.map(icon => (
                                            <TouchableOpacity key={icon} onPress={() => setNewCatIcon(icon)} style={{ marginRight: 16 }}>
                                                <Avatar.Icon
                                                    icon={icon}
                                                    size={48}
                                                    style={{ backgroundColor: newCatIcon === icon ? theme.colors.secondaryContainer : '#F3F4F6' }}
                                                    color={newCatIcon === icon ? theme.colors.primary : '#6B7280'}
                                                />
                                            </TouchableOpacity>
                                        ))}
                                    </ScrollView>
                                    <View style={styles.modalActions}>
                                        <Button onPress={() => setIsAddingCategory(false)} style={{ flex: 1, marginRight: 8 }}>Cancel</Button>
                                        <Button mode="contained" onPress={handleCreateCategory} style={{ flex: 1 }}>Create</Button>
                                    </View>
                                </View>
                            )}
                        </Modal>
                    </Portal>

                    <Snackbar
                        visible={!!localError || !!error}
                        onDismiss={() => { setLocalError(null); resetMessages(); }}
                        duration={3000}
                        style={{ backgroundColor: theme.colors.error }}
                    >
                        {localError || error}
                    </Snackbar>
                </View>
            </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
    );
};

const styles = StyleSheet.create({
    container: { flexGrow: 1, paddingBottom: 100 },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4, paddingVertical: 8 },
    headerTitle: { fontSize: 18, fontWeight: '600' },

    toggleContainer: { paddingHorizontal: 24, marginBottom: 24, marginTop: 8 },
    segmentedBtn: { borderColor: 'transparent' },

    amountContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 32 },
    currencySymbol: { fontSize: 32, fontWeight: 'bold', marginRight: 4, marginTop: 12 },
    amountInput: { fontSize: 64, fontWeight: '800', backgroundColor: 'transparent', textAlign: 'center', minWidth: 100, height: 80 },

    categorySection: { marginBottom: 32 },
    sectionLabel: { fontSize: 12, color: '#9CA3AF', fontWeight: '700', marginBottom: 16, textTransform: 'uppercase', letterSpacing: 1, marginLeft: 24 },
    quickCatContainer: { paddingHorizontal: 24 },
    catCircle: { width: 64, height: 64, borderRadius: 32, justifyContent: 'center', alignItems: 'center', marginBottom: 8, borderWidth: 2 },
    catLabel: { fontSize: 12, color: '#6B7280', textAlign: 'center', maxWidth: 70 },

    detailsContainer: { backgroundColor: '#F9FAFB', marginHorizontal: 24, borderRadius: 24, padding: 8, borderWidth: 1, borderColor: '#F3F4F6' },
    inputRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, paddingHorizontal: 16 },
    inputIcon: { marginRight: 16 },
    dateSelector: { flexDirection: 'row', alignItems: 'center', flex: 1 },
    dateText: { fontSize: 16, color: '#1F2937', fontWeight: '500', flex: 1 },
    dateBadge: { backgroundColor: '#E0E7FF', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
    dateBadgeText: { fontSize: 10, fontWeight: 'bold', color: '#4F46E5' },

    inlineInput: { flex: 1, backgroundColor: 'transparent', fontSize: 16, paddingHorizontal: 0, height: 24 },
    divider: { marginLeft: 56, backgroundColor: '#E5E7EB' },

    attachRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 16, paddingHorizontal: 16 },
    attachText: { fontSize: 16, color: '#4B5563' },

    footer: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 24, backgroundColor: 'white', borderTopWidth: 1, borderTopColor: '#F3F4F6' },
    saveBtn: { borderRadius: 16, elevation: 4 },

    modal: { backgroundColor: 'white', padding: 24, margin: 20, borderRadius: 24 },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 },
    modalTitle: { fontSize: 20, fontWeight: 'bold' },
    gridContainer: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
    gridItem: { width: '30%', alignItems: 'center', marginBottom: 24 },
    gridLabel: { marginTop: 8, fontSize: 12, color: '#4B5563', textAlign: 'center' },
    modalActions: { flexDirection: 'row', marginTop: 16 }
});

export default AddTransaction;
