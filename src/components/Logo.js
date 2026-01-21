import React from 'react';
import Svg, { Path, Defs, LinearGradient, Stop, Circle } from 'react-native-svg';
import { View } from 'react-native';

const Logo = ({ size = 40 }) => {
    return (
        <View style={{ width: size, height: size }}>
            <Svg width="100%" height="100%" viewBox="0 0 100 100">
                <Defs>
                    <LinearGradient id="grad" x1="0" y1="0" x2="1" y2="1">
                        <Stop offset="0" stopColor="#4F46E5" stopOpacity="1" />
                        <Stop offset="1" stopColor="#7C3AED" stopOpacity="1" />
                    </LinearGradient>
                </Defs>
                {/* Background Circle */}
                <Circle cx="50" cy="50" r="50" fill="url(#grad)" />

                {/* Abstract F / Chart shape */}
                <Path
                    d="M30 30 H75 A 5 5 0 0 1 80 35 V45 A 5 5 0 0 1 75 50 H45 V75 A 5 5 0 0 1 40 80 H35 A 5 5 0 0 1 30 75 Z"
                    fill="white"
                />
                <Path
                    d="M45 45 H70 A 3 3 0 0 1 73 48 V52 A 3 3 0 0 1 70 55 H45 Z"
                    fill="white"
                    opacity="0.9"
                />
                <Circle cx="75" cy="75" r="10" fill="#10B981" />
            </Svg>
        </View>
    );
};

export default Logo;
