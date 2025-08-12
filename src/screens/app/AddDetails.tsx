// Simple and Working AddDetails Component for React Native CLI
import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  ScrollView, 
  StyleSheet, 
  Platform, 
  Linking,
  PermissionsAndroid,
  Alert
} from 'react-native';
import Toast from 'react-native-toast-message';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { launchImageLibrary } from 'react-native-image-picker';
import { addData } from '@/controller/DoctorDetail.controller';
import { useNavigation } from '@react-navigation/native';

const language = [
  { id: 1, name: 'Hindi' },
  { id: 2, name: 'Marathi' },
  { id: 3, name: 'Gujarati' },
  { id: 4, name: 'Tamil' },
  { id: 5, name: 'Kannada' },
  { id: 6, name: 'Telugu' },
  { id: 7, name: 'Malayalam' },
  { id: 8, name: 'Bengali' },
  { id: 9, name: 'Odia' },
  { id: 10, name: 'Punjabi' },
  { id: 11, name: 'English' },
];

export default function AddDetails() {
  const navigation = useNavigation();
  const [image, setImage] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConsentGiven, setIsConsentGiven] = useState(false);
  const [selectedLang, setSelectedLang] = useState('');
  const [docName, setDocName] = useState('');
  const [speciality, setSpeciality] = useState('');
  const [city, setCity] = useState('');
  const [phone, setPhone] = useState('');

  // Simple permission request
  const requestPermissions = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.requestMultiple([
          PermissionsAndroid.PERMISSIONS.CAMERA,
          PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
          PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
        ]);
        return true;
      } catch (err) {
        console.log(err);
        return false;
      }
    }
    return true;
  };

  const handleFileInputImage = async () => {
    await requestPermissions();

    const options = {
      mediaType: 'photo',
      includeBase64: false,
      maxHeight: 2000,
      maxWidth: 2000,
      quality: 0.7,
    };

    launchImageLibrary(options, (response) => {
      if (response.didCancel || response.errorMessage) {
        return;
      }

      if (response.assets && response.assets[0]) {
        const selectedImage = response.assets[0];
        if (selectedImage.uri) {
          setImage(selectedImage.uri);
          AsyncStorage.setItem('image', selectedImage.uri);
        }
      }
    });
  };

const handleFormSubmit = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    // Validation
    if (!docName || !speciality || !city || !phone || !selectedLang || !image) {
      Toast.show({ type: 'error', text1: 'Error', text2: 'Fill all fields!' });
      setIsSubmitting(false);
      return;
    }

    try {
      const empId = await AsyncStorage.getItem('emp_id');
      if (!empId) {
        Toast.show({ type: 'error', text1: 'Error', text2: 'User not found' });
        // navigation.replace('login');
        return;
      }

      Toast.show({ 
        type: 'success', 
        text1: 'Success', 
        text2: 'Video generated and saved!' 
      });

      // Send only form data to backend (no image/video)
      const formData = new FormData();
      formData.append('doc_name', docName);
      formData.append('speciality', speciality);
      formData.append('city', city);
      formData.append('phone', phone);
      formData.append('language', selectedLang);
      formData.append('empId', empId);

      // Send to backend for database storage only
      const response = await addData(formData);

      if (response.status === 200 && response.data.success) {
        console.log("data proccess")
      } else {
        throw new Error(response.data.message || 'Database update failed');
      }
    } catch (error: any) {
      console.error('Submission error:', error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message || 'Failed to submit form'
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.contentContainer}>
          <Text style={styles.title}>Add Details</Text>
          
          <View style={styles.formContainer}>
            {/* Doctor Name */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Doctor Name</Text>
              <View style={styles.inputWrapper}>
                <Text style={styles.prefix}>Dr.</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter Dr. name..."
                  value={docName}
                  onChangeText={setDocName}
                  autoCapitalize="words"
                />
              </View>
            </View>

            {/* Speciality */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Doctor's Speciality</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="Enter Dr. Speciality"
                  value={speciality}
                  onChangeText={setSpeciality}
                  autoCapitalize="words"
                />
              </View>
            </View>

            {/* City */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>City</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="Write City here..."
                  value={city}
                  onChangeText={setCity}
                  autoCapitalize="words"
                />
              </View>
            </View>

            {/* Language Selection */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Select Language</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="Select a language..."
                  value={selectedLang}
                  onChangeText={setSelectedLang}
                  onFocus={() => {
                    // Simple language selection - you can replace with proper picker
                    Alert.alert(
                      'Select Language',
                      'Choose your preferred language',
                      language.map(lang => ({
                        text: lang.name,
                        onPress: () => setSelectedLang(lang.name)
                      }))
                    );
                  }}
                />
              </View>
            </View>

            {/* Phone */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Phone Number</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="Write Phone Number here..."
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  maxLength={10}
                />
              </View>
            </View>

            {/* Profile Photo */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Profile Photo</Text>
              <TouchableOpacity style={styles.inputWrapper} onPress={handleFileInputImage}>
                <Text style={[styles.input, { color: image ? '#000' : '#999' }]}>
                  {image ? 'Photo Selected ✓' : 'Select Photo here...'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Consent */}
            <View style={styles.consentContainer}>
              <Text style={styles.consentText}>
                I have been contacted to participate in{' '}
                <Text style={styles.bold}>Diabetes Neuropathy Awareness Week</Text>{' '}
                to spread a message regarding neuropathy awareness.
                {'\n\n'}
                I understand that as a process of creating content for the neuropathy 
                awareness video, my personal details will be collected.
                {'\n\n'}
                I have read and understood the data privacy terms & conditions of Dr. Reddy's at{' '}
                <Text style={styles.link} onPress={() => Linking.openURL('https://www.drreddys.com')}>
                  Dr. Reddy's Laboratories
                </Text>.
                {'\n\n'}
                I hereby provide my consent for collection of my personal details.
              </Text>
              
              <View style={styles.checkboxContainer}>
                <TouchableOpacity
                  style={[styles.checkbox, isConsentGiven && styles.checkboxChecked]}
                  onPress={() => setIsConsentGiven(!isConsentGiven)}
                >
                  {isConsentGiven && <Text style={styles.checkmark}>✓</Text>}
                </TouchableOpacity>
                <Text style={styles.checkboxLabel}>I agree and provide my consent.</Text>
              </View>
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              style={[
                styles.submitButton, 
                (!isConsentGiven || isSubmitting) && styles.submitButtonDisabled
              ]}
              onPress={handleFormSubmit}
              disabled={!isConsentGiven || isSubmitting}
            >
              <Text style={styles.submitButtonText}>
                {isSubmitting ? 'Processing...' : 'Submit Details'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
      <Toast />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollContainer: {
    flexGrow: 1,
    padding: 20,
  },
  contentContainer: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#522E90',
    textAlign: 'center',
    marginBottom: 30,
  },
  formContainer: {
    flex: 1,
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#522E90',
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#ddd',
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 12,
    backgroundColor: '#f9f9f9',
  },
  prefix: {
    fontSize: 16,
    color: '#666',
    marginRight: 8,
    fontWeight: '500',
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  consentContainer: {
    borderWidth: 2,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    padding: 15,
    backgroundColor: '#f9f9f9',
    marginBottom: 25,
  },
  consentText: {
    fontSize: 13,
    color: '#555',
    lineHeight: 20,
    marginBottom: 15,
  },
  bold: {
    fontWeight: '700',
  },
  link: {
    color: '#2563eb',
    textDecorationLine: 'underline',
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkbox: {
    width: 22,
    height: 22,
    borderWidth: 2,
    borderColor: '#ddd',
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
    backgroundColor: '#fff',
  },
  checkboxChecked: {
    backgroundColor: '#522E90',
    borderColor: '#522E90',
  },
  checkmark: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  checkboxLabel: {
    fontSize: 14,
    color: '#555',
    flex: 1,
  },
  submitButton: {
    backgroundColor: '#522E90',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    marginTop: 10,
  },
  submitButtonDisabled: {
    backgroundColor: '#ccc',
    opacity: 0.7,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
});