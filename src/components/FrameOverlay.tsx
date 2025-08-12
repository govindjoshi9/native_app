import React, { forwardRef } from 'react';
import { View, Text, Image, StyleSheet, Dimensions } from 'react-native';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

interface FrameOverlayProps {
  backgroundImage: string;
  profileImage: string;
  name: string;
  speciality: string;
  phone: string;
  style?: any;
}

const FrameOverlay = forwardRef<View, FrameOverlayProps>(
  ({ backgroundImage, profileImage, name, speciality, phone, style }, ref) => {
    return (
      <View ref={ref} style={[styles.container, style]}>
        {/* Background Image */}
        <Image
          source={{ uri: backgroundImage }}
          style={styles.backgroundImage}
          resizeMode="cover"
        />
        
        {/* Profile Image with better positioning */}
        <View style={styles.profileContainer}>
          <Image
            source={{ uri: profileImage }}
            style={styles.profileImage}
            resizeMode="cover"
          />
        </View>
        
        {/* Text Overlay with better styling */}
        <View style={styles.textContainer}>
          <Text style={styles.nameText}>Dr. {name}</Text>
          <Text style={styles.specialityText}>{speciality}</Text>
          <Text style={styles.phoneText}>{phone}</Text>
        </View>       
        <View style={styles.gradientOverlay} />
      </View>
    );
  }
);

const styles = StyleSheet.create({
  container: {
    width: 1920,
    height: 1080,
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#000', // Fallback background
  },
  backgroundImage: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    top: 0,
    left: 0,
    zIndex: 1,
  },
  profileContainer: {
    position: 'absolute',
    width: 586,
    height: 838,
    top: 136,
    left: 148,
    zIndex: 3,
    borderRadius: 280,
    overflow: 'hidden',
    // Add shadow for better depth
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  profileImage: {
    width: '100%',
    height: '100%',
  },
  textContainer: {
    position: 'absolute',
    top: 525,
    left: 840,
    zIndex: 4,
    maxWidth: 1000, // Prevent text overflow
  },
  nameText: {
    fontSize: 56,
    color: '#FFFFFF',
    fontWeight: '700',
    marginBottom: 8,
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 3, height: 3 },
    textShadowRadius: 6,
    fontFamily: 'System', // Use system font for better compatibility
  },
  specialityText: {
    fontSize: 36,
    color: '#FFFFFF',
    fontWeight: '600',
    marginBottom: 8,
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
    fontFamily: 'System',
  },
  phoneText: {
    fontSize: 34,
    color: '#FFFFFF',
    fontWeight: '600',
    textShadowColor: 'rgba(0, 0, 0, 0.8)',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
    fontFamily: 'System',
  },
  gradientOverlay: {
    position: 'absolute',
    top: 500,
    left: 800,
    width: 1120,
    height: 400,
    backgroundColor: 'transparent',
    zIndex: 2,
    // Add gradient background for better text readability
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 50,
  },
});

export default FrameOverlay;