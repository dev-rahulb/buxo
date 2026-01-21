import * as LocalAuthentication from 'expo-local-authentication';
import { Alert } from 'react-native';

export const AuthService = {
    hasHardware: async () => {
        try {
            const hasHardware = await LocalAuthentication.hasHardwareAsync();
            const isEnrolled = await LocalAuthentication.isEnrolledAsync();
            return hasHardware && isEnrolled;
        } catch (e) {
            return false;
        }
    },

    authenticate: async () => {
        try {
            const result = await LocalAuthentication.authenticateAsync({
                promptMessage: 'Unlock FinTrack',
                fallbackLabel: 'Use Passcode',
                disableDeviceFallback: false,
                cancelLabel: 'Cancel'
            });
            return result.success;
        } catch (error) {
            console.log("Auth Error", error);
            // In simulator this might fail if not enrolled
            return false;
        }
    }
};
