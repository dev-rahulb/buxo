import React from 'react';
import { View, StyleSheet, Image, Dimensions } from 'react-native';
import { Text, Button, useTheme, Avatar } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DataManager } from '../database/database';

const Onboarding = ({ navigation }) => {
    const theme = useTheme();

    const [step, setStep] = React.useState(0);

    const handleNext = () => setStep(step + 1);

    const handleComplete = async () => {
        await DataManager.setSetting('onboarding_completed', 'true');
        navigation.reset({
            index: 0,
            routes: [{ name: 'Dashboard' }],
        });
    };

    const steps = [
        {
            title: "Welcome to FinTrack",
            desc: "Manage your personal finances with complete privacy and ease.",
            icon: "wallet",
            features: ["🔒 Offline-First & Private", "📊 Visualize Spending", "🎯 Set Monthly Budgets"]
        },
        {
            title: "Automate & Save",
            desc: "Never miss a bill and save for your dreams.",
            icon: "calendar-clock",
            features: ["🔄 Recurring Transactions", "🏁 Savings Goals", "📎 Attach Receipts"]
        },
        {
            title: "Ready to Start?",
            desc: "Take control of your financial future today.",
            icon: "rocket-launch",
            features: []
        }
    ];

    const currentStep = steps[step];

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.content}>
                <View style={[styles.iconContainer, { backgroundColor: theme.colors.secondaryContainer }]}>
                    <Avatar.Icon icon={currentStep.icon} size={64} style={{ backgroundColor: 'transparent' }} color={theme.colors.primary} />
                </View>
                <Text variant="headlineMedium" style={styles.title}>{currentStep.title}</Text>
                <Text variant="bodyLarge" style={styles.description}>
                    {currentStep.desc}
                </Text>

                <View style={styles.featureList}>
                    {currentStep.features.map((f, i) => (
                        <Text key={i} style={styles.feature}>{f}</Text>
                    ))}
                </View>

                {/* Dots Indicator */}
                <View style={styles.dotsContainer}>
                    {steps.map((_, i) => (
                        <View key={i} style={[styles.dot, step === i && { backgroundColor: theme.colors.primary, width: 24 }]} />
                    ))}
                </View>
            </View>

            <View style={styles.footer}>
                {step < steps.length - 1 ? (
                    <Button
                        mode="contained"
                        onPress={handleNext}
                        contentStyle={{ height: 50 }}
                        labelStyle={{ fontSize: 18 }}
                    >
                        Next
                    </Button>
                ) : (
                    <Button
                        mode="contained"
                        onPress={handleComplete}
                        contentStyle={{ height: 50 }}
                        labelStyle={{ fontSize: 18 }}
                    >
                        Get Started
                    </Button>
                )}
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: 'white' },
    content: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
    iconContainer: {
        width: 100, height: 100, borderRadius: 50,
        justifyContent: 'center', alignItems: 'center', marginBottom: 24
    },
    title: { fontWeight: 'bold', color: '#333', marginBottom: 12, textAlign: 'center' },
    description: { textAlign: 'center', color: '#666', marginBottom: 32 },
    featureList: { alignItems: 'flex-start', marginBottom: 40 },
    feature: { fontSize: 16, marginBottom: 12, color: '#444' },
    footer: { padding: 24 },
    dotsContainer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 20 },
    dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#DDD', marginHorizontal: 4 }
});

export default Onboarding;
