import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import Dashboard from '../screens/Dashboard';
import History from '../screens/History';
import Settings from '../screens/Settings';
import AddTransaction from '../screens/AddTransaction';
import Onboarding from '../screens/Onboarding';
import RecurringRules from '../screens/RecurringRules';
import Goals from '../screens/Goals';

const Stack = createNativeStackNavigator();

export default function AppNavigator({ initialRouteName }) {
    return (
        <Stack.Navigator initialRouteName={initialRouteName || "Dashboard"}>
            <Stack.Screen
                name="Onboarding"
                component={Onboarding}
                options={{ headerShown: false }}
            />
            <Stack.Screen
                name="Dashboard"
                component={Dashboard}
                options={{ headerShown: false }}
            />
            <Stack.Screen
                name="History"
                component={History}
                options={{
                    title: 'All Transactions',
                    headerStyle: { backgroundColor: '#FAFAFA' },
                    headerShadowVisible: false,
                    headerTitleStyle: { fontWeight: '700' },
                    animation: 'slide_from_right'
                }}
            />
            <Stack.Screen
                name="Settings"
                component={Settings}
                options={{
                    title: 'Settings',
                    headerStyle: { backgroundColor: '#FAFAFA' },
                    headerShadowVisible: false,
                    headerTitleStyle: { fontWeight: '700' },
                    animation: 'slide_from_right'
                }}
            />
            <Stack.Screen
                name="AddTransaction"
                component={AddTransaction}
                options={{
                    presentation: 'modal',
                    animation: 'slide_from_bottom',
                    headerShown: false
                }}
            />
            <Stack.Screen
                name="RecurringRules"
                component={RecurringRules}
                options={{
                    title: 'Recurring Payments',
                    headerStyle: { backgroundColor: '#FAFAFA' },
                }}
            />
            <Stack.Screen
                name="Goals"
                component={Goals}
                options={{
                    title: 'Savings Goals',
                    headerStyle: { backgroundColor: '#FAFAFA' },
                }}
            />
        </Stack.Navigator>
    );
}
