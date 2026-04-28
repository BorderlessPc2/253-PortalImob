import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Dimensions, Easing, ImageSourcePropType } from 'react-native';

const { width } = Dimensions.get('window');

interface SplashScreenProps {
  onAnimationComplete: () => void;
}

export default function SplashScreen({ onAnimationComplete }: SplashScreenProps) {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.75)).current;
  const translateY = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    const showLogo = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 700,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.timing(scale, {
          toValue: 1.06,
          duration: 650,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 1,
          duration: 350,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 700,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);

    Animated.sequence([
      showLogo,
      Animated.delay(900),
    ]).start(() => onAnimationComplete());
  }, []);

  const logo: ImageSourcePropType = require('../../assets/images/01.1.png');
  const logoSize = Math.min(width * 0.38, 220);

  return (
    <View style={styles.container}>
      <Animated.Image
        source={logo}
        resizeMode="contain"
        style={{
          width: logoSize,
          height: logoSize,
          opacity,
          transform: [{ scale }, { translateY }],
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#4B83FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
});


