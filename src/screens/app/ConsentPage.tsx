import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient'; 
import { StackNavigationProp } from '@react-navigation/stack';

type RootStackParamList = {
  Dashboard: undefined;
  ConsentPage: undefined;
  AddDetails: undefined;
  WithoutConsent: undefined;
};

type NavigationProp = StackNavigationProp<RootStackParamList>;

export default function ConsentPage() {
  const navigation = useNavigation<NavigationProp>();

  const handleConcent = () => {
    navigation.navigate('AddDetails');
  };

  const handleWithOutConcent = () => {
    navigation.navigate('WithoutConsent');
  };

  return (
    <LinearGradient
      colors={['#522E90', '#e3dcee', '#b9b3b7']}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.contentContainer}>
          <TouchableOpacity style={styles.button} onPress={handleConcent}>
            <Text style={styles.buttonText}>With Consent</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.button} onPress={handleWithOutConcent}>
            <Text style={styles.buttonText}>Without Consent</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    padding: 20,
  },
  contentContainer: {
    backgroundColor: '#fff',
    borderTopWidth: 4,
    borderTopColor: '#522E90',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
    padding: 10,
    flex: 1,
  },
  button: {
    backgroundColor: '#522E90',
    borderRadius: 20,
    padding: 16,
    alignItems: 'center',
    marginBottom: 20,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
});