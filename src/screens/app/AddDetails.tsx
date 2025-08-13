import React, { useState, useEffect, useRef } from 'react';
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
  Alert,
  Image,
  Modal,
  FlatList,
} from 'react-native';
import Toast from 'react-native-toast-message';
import AsyncStorage from '@react-native-async-storage/async-storage';
import RNFS from 'react-native-fs';
import { launchImageLibrary, ImagePickerResponse, MediaType } from 'react-native-image-picker';
import { addData } from '@/controller/DoctorDetail.controller';
import { useNavigation } from '@react-navigation/native';
import { FFmpegKit, ReturnCode } from 'react-native-ffmpeg-wrapper';
import {
  processVideoWithFFmpeg,
  saveVideoToGalleryWithFFmpeg,
  clearCacheWithFFmpeg,
  testVideoDownloadWithFFmpeg,
  getProcessingInfoWithFFmpeg,
  isFFmpegAvailable,
} from '../../types/videoProcessorFFmpegWrapper';
import FrameGenerator, { FrameGeneratorRef } from '../../components/FrameGenerator';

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

const videoLinks: { [key: string]: string } = {
  Hindi: 'https://scivision.sgp1.cdn.digitaloceanspaces.com/drl_videorx/original_Hindi.mp4',
  Marathi: 'https://scivision.sgp1.cdn.digitaloceanspaces.com/drl_videorx/original_Marathi.mp4',
  Gujarati: 'https://scivision.sgp1.cdn.digitaloceanspaces.com/drl_videorx/original_Gujarati.mp4',
  Tamil: 'https://scivision.sgp1.cdn.digitaloceanspaces.com/drl_videorx/original_Tamil.mp4',
  Kannada: 'https://scivision.sgp1.cdn.digitaloceanspaces.com/drl_videorx/original_Kannada.mp4',
  Telugu: 'https://scivision.sgp1.cdn.digitaloceanspaces.com/drl_videorx/original_Telugu.mp4',
  Malayalam: 'https://scivision.sgp1.cdn.digitaloceanspaces.com/drl_videorx/original_Malayalam.mp4',
  Bengali: 'https://scivision.sgp1.cdn.digitaloceanspaces.com/drl_videorx/original_Bengali.mp4',
  Odia: 'https://scivision.sgp1.cdn.digitaloceanspaces.com/drl_videorx/original_Odia.mp4',
  Punjabi: 'https://scivision.sgp1.cdn.digitaloceanspaces.com/drl_videorx/original_Punjabi.mp4',
  English: 'https://scivision.sgp1.cdn.digitaloceanspaces.com/drl_videorx/original_English.mp4',
};

export default function AddDetailsFinal() {
  const navigation = useNavigation();
  const frameGeneratorRef = useRef<FrameGeneratorRef>(null);

  const [image, setImage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConsentGiven, setIsConsentGiven] = useState(false);
  const [selectedLang, setSelectedLang] = useState('');
  const [docName, setDocName] = useState('');
  const [speciality, setSpeciality] = useState('');
  const [city, setCity] = useState('');
  const [phone, setPhone] = useState('');
  const [processingStatus, setProcessingStatus] = useState('');
  const [showLanguageModal, setShowLanguageModal] = useState(false);

  useEffect(() => {
    setProcessingStatus('✅ FFmpeg Mode - Frontend Overlay Processing');
    setTimeout(() => setProcessingStatus(''), 3000);
  }, []);

  useEffect(() => {
    const testConnectivity = async () => {
      if (!selectedLang || !videoLinks[selectedLang]) return;

      setProcessingStatus('Testing video connectivity...');
      try {
        const canDownload = await testVideoDownloadWithFFmpeg(videoLinks[selectedLang]);
        if (canDownload) {
          setProcessingStatus(`✅ ${selectedLang} video ready for overlay processing`);
        } else {
          setProcessingStatus(`❌ ${selectedLang} video not accessible`);
        }
      } catch (error) {
        setProcessingStatus(`❌ Connection test failed`);
      }

      setTimeout(() => setProcessingStatus(''), 3000);
    };

    testConnectivity();
  }, [selectedLang]);

  const testFFmpeg = async () => {
    try {
      const session = await FFmpegKit.execute('-version');
      const returnCode = await session.getReturnCode();
      console.log('FFmpeg version test success:', ReturnCode.isSuccess(returnCode));
      const logs = await session.getLogs();
      console.log('FFmpeg logs:', logs);
      Toast.show({
        type: 'success',
        text1: 'FFmpeg Test',
        text2: 'FFmpeg is working correctly!',
      });
    } catch (error) {
      console.error('FFmpeg test failed:', error);
      Toast.show({
        type: 'error',
        text1: 'FFmpeg Test',
        text2: 'FFmpeg failed to initialize',
      });
    }
  };

  const requestPermissions = async (): Promise<boolean> => {
    if (Platform.OS !== 'android') {
      return true;
    }

    try {
      console.log('🔐 Requesting Android permissions...');
      const androidVersion = Platform.Version as number;
      console.log('📱 Android version:', androidVersion);

      let permissions: string[] = [];

      if (androidVersion >= 33) {
        permissions = [
          PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES,
          PermissionsAndroid.PERMISSIONS.READ_MEDIA_VIDEO,
          PermissionsAndroid.PERMISSIONS.CAMERA,
        ];
      } else if (androidVersion >= 23) {
        permissions = [
          PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
          PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
          PermissionsAndroid.PERMISSIONS.CAMERA,
        ];
      } else {
        return true;
      }

      console.log('📋 Requesting permissions:', permissions);

      const results: { [key: string]: string } = {};
      for (const permission of permissions) {
        try {
          console.log(`🔑 Requesting: ${permission}`);
          const result = await PermissionsAndroid.request(permission, {
            title: 'VideoRx Permissions',
            message: 'VideoRx needs access to your camera and storage to create personalized videos with overlay.',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          });
          results[permission] = result;
          console.log(`✅ ${permission}: ${result}`);
        } catch (error) {
          console.error(`❌ Error requesting ${permission}:`, error);
          results[permission] = PermissionsAndroid.RESULTS.DENIED;
        }
      }

      const allGranted = Object.values(results).every(
        (result) => result === PermissionsAndroid.RESULTS.GRANTED
      );

      console.log('🎯 All permissions granted:', allGranted);
      return allGranted;
    } catch (error) {
      console.error('❌ Permission request error:', error);
      return false;
    }
  };

  const handleFileInputImage = async () => {
    try {
      console.log('📸 Starting image selection process...');

      if (Platform.OS === 'android') {
        const hasPermission = await requestPermissions();
        if (!hasPermission) {
          Alert.alert(
            'Permissions Required',
            'VideoRx needs access to your photos and camera to create personalized videos with overlay.',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Try Again', onPress: () => handleFileInputImage() },
            ]
          );
          return;
        }
      }

      console.log('✅ Permissions granted, launching image library...');

      const options = {
        mediaType: 'photo' as MediaType,
        includeBase64: false,
        maxHeight: 2000,
        maxWidth: 2000,
        quality: 0.8,
        selectionLimit: 1,
      };

      launchImageLibrary(options, (response: ImagePickerResponse) => {
        console.log('📱 Image picker response:', response);

        if (response.didCancel) {
          console.log('❌ User cancelled image selection');
          return;
        }

        if (response.errorMessage) {
          console.error('❌ Image picker error:', response.errorMessage);
          Toast.show({
            type: 'error',
            text1: 'Image Selection Error',
            text2: response.errorMessage,
          });
          return;
        }

        if (response.assets && response.assets[0]) {
          const selectedImage = response.assets[0];
          console.log('✅ Selected image:', selectedImage);

          if (selectedImage.uri) {
            setImage(selectedImage.uri);
            AsyncStorage.setItem('image', selectedImage.uri);
            Toast.show({
              type: 'success',
              text1: 'Image Selected',
              text2: 'Profile photo ready for overlay processing',
            });
          } else {
            Toast.show({
              type: 'error',
              text1: 'Error',
              text2: 'Could not get image URI',
            });
          }
        } else {
          Toast.show({
            type: 'error',
            text1: 'Error',
            text2: 'No image was selected',
          });
        }
      });
    } catch (error) {
      console.error('❌ Error in handleFileInputImage:', error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to open image picker',
      });
    }
  };

  const handleFormSubmit = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setProcessingStatus('Validating form...');

    if (!docName.trim()) {
      Toast.show({ type: 'error', text1: 'Error', text2: 'Doctor name is required!' });
      setIsSubmitting(false);
      setProcessingStatus('');
      return;
    }

    if (!speciality.trim()) {
      Toast.show({ type: 'error', text1: 'Error', text2: 'Speciality is required!' });
      setIsSubmitting(false);
      setProcessingStatus('');
      return;
    }

    if (!city.trim()) {
      Toast.show({ type: 'error', text1: 'Error', text2: 'City is required!' });
      setIsSubmitting(false);
      setProcessingStatus('');
      return;
    }

    if (!phone.trim() || phone.length < 10) {
      Toast.show({ type: 'error', text1: 'Error', text2: 'Valid phone number is required!' });
      setIsSubmitting(false);
      setProcessingStatus('');
      return;
    }

    if (!selectedLang) {
      Toast.show({ type: 'error', text1: 'Error', text2: 'Please select a language!' });
      setIsSubmitting(false);
      setProcessingStatus('');
      return;
    }

    if (!image) {
      Toast.show({ type: 'error', text1: 'Error', text2: 'Profile photo is required!' });
      setIsSubmitting(false);
      setProcessingStatus('');
      return;
    }

    try {
      const empId = await AsyncStorage.getItem('emp_id');
      if (!empId) {
        Toast.show({ type: 'error', text1: 'Error', text2: 'User not found' });
        setIsSubmitting(false);
        setProcessingStatus('');
        return;
      }

      setProcessingStatus('Starting overlay processing...');

      const selectedVideoUrl = videoLinks[selectedLang];
      const doctorDetails = {
        name: docName.trim(),
        speciality: speciality.trim(),
        phone: phone.trim(),
      };

      console.log('🎬 Starting video processing with overlay...');
      console.log('📹 Video URL:', selectedVideoUrl);
      console.log('👨‍⚕️ Doctor Details:', doctorDetails);
      console.log('🖼️ Profile Image:', image);

      let frameImageUri: string | undefined;

      if (frameGeneratorRef.current) {
        try {
          setProcessingStatus('Generating overlay frame from template...');
          frameImageUri = await frameGeneratorRef.current.captureFrame();
          console.log('✅ Overlay frame generated:', frameImageUri);

          // Save frame for debugging
          const debugDir = `${RNFS.ExternalStorageDirectoryPath}/VideoRx`;
          const debugFramePath = `${debugDir}/debug_frame_${Date.now()}.png`;
          await RNFS.mkdir(debugDir);
          await RNFS.copyFile(frameImageUri.replace('file://', ''), debugFramePath);
          console.log('Debug frame saved to:', debugFramePath);
          Toast.show({
            type: 'info',
            text1: 'Debug',
            text2: `Frame saved to ${debugFramePath}`,
          });
        } catch (frameError) {
          console.warn('⚠️ Frame generation failed:', frameError);
          throw frameError;
        }
      } else {
        throw new Error('Frame generator not available');
      }

      setProcessingStatus('Processing video with 5-sec overlay...');

      const processedVideoPath = await processVideoWithFFmpeg(
        selectedVideoUrl,
        image,
        doctorDetails,
        selectedLang,
        frameImageUri
      );

      // Save video for debugging
      const debugVideoPath = `${RNFS.ExternalStorageDirectoryPath}/VideoRx/debug_video_${Date.now()}.mp4`;
      await RNFS.copyFile(processedVideoPath, debugVideoPath);
      console.log('Debug video saved to:', debugVideoPath);
      Toast.show({
        type: 'info',
        text1: 'Debug',
        text2: `Video saved to ${debugVideoPath}`,
      });

      console.log('✅ Video processing completed:', processedVideoPath);
      setProcessingStatus('Saving processed video to gallery...');

      await saveVideoToGalleryWithFFmpeg(processedVideoPath);

      setProcessingStatus('Saving form data...');

      const formData = new FormData();
      formData.append('doc_name', docName.trim());
      formData.append('speciality', speciality.trim());
      formData.append('city', city.trim());
      formData.append('phone', phone.trim());
      formData.append('language', selectedLang);
      formData.append('empId', empId);

      const response = await addData(formData);

      if (response.status === 200 && response.data.success) {
        setProcessingStatus('✅ Complete!');

        Toast.show({
          type: 'success',
          text1: 'Success!',
          text2: 'Video with overlay saved to VideoRx gallery!',
        });

        setDocName('');
        setSpeciality('');
        setCity('');
        setPhone('');
        setSelectedLang('');
        setImage(null);
        setIsConsentGiven(false);
        await AsyncStorage.removeItem('image');

        console.log('✅ Form submission completed successfully');
      } else {
        throw new Error(response.data.message || 'Database update failed');
      }
    } catch (error: any) {
      console.error('❌ Submission error:', error);
      setProcessingStatus('❌ Processing failed');

      Toast.show({
        type: 'error',
        text1: 'Processing Error',
        text2: error.message || 'Failed to process video with overlay',
      });
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setProcessingStatus(''), 3000);
    }
  };

  const clearCache = async () => {
    try {
      await clearCacheWithFFmpeg();
      Toast.show({
        type: 'success',
        text1: 'Cache Cleared',
        text2: 'All temporary files removed',
      });
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Cache Clear Failed',
        text2: 'Could not clear temporary files',
      });
    }
  };

  const selectLanguage = (lang: string) => {
    setSelectedLang(lang);
    setShowLanguageModal(false);
  };

  const renderLanguageItem = ({ item }: { item: { id: number; name: string } }) => (
    <TouchableOpacity style={styles.languageItem} onPress={() => selectLanguage(item.name)}>
      <Text style={styles.languageItemText}>{item.name}</Text>
      {selectedLang === item.name && <Text style={styles.selectedIcon}>✓</Text>}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.contentContainer}>
          <Text style={styles.title}>VideoRx Overlay Generator</Text>

          <View style={styles.statusContainer}>
            <Text style={styles.statusText}>Processing Mode: 🎯 Frontend with FFmpeg Overlay</Text>
            {processingStatus ? <Text style={styles.processingStatus}>{processingStatus}</Text> : null}
          </View>

          <TouchableOpacity style={styles.clearCacheButton} onPress={testFFmpeg} disabled={isSubmitting}>
            <Text style={styles.clearCacheButtonText}>Test FFmpeg</Text>
          </TouchableOpacity>

          <View style={styles.formContainer}>
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Doctor Name *</Text>
              <View style={styles.inputWrapper}>
                <Text style={styles.prefix}>Dr.</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter Dr. name..."
                  value={docName}
                  onChangeText={setDocName}
                  autoCapitalize="words"
                  editable={!isSubmitting}
                />
              </View>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Doctor's Speciality *</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="Enter Dr. Speciality"
                  value={speciality}
                  onChangeText={setSpeciality}
                  autoCapitalize="words"
                  editable={!isSubmitting}
                />
              </View>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>City *</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="Write City here..."
                  value={city}
                  onChangeText={setCity}
                  autoCapitalize="words"
                  editable={!isSubmitting}
                />
              </View>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Select Language *</Text>
              <TouchableOpacity
                style={styles.inputWrapper}
                onPress={() => !isSubmitting && setShowLanguageModal(true)}
                disabled={isSubmitting}
              >
                <Text style={[styles.input, { color: selectedLang ? '#333' : '#999' }]}>
                  {selectedLang || 'Select a language...'}
                </Text>
                <Text style={styles.dropdownIcon}>▼</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Phone Number *</Text>
              <View style={styles.inputWrapper}>
                <TextInput
                  style={styles.input}
                  placeholder="Write Phone Number here..."
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  maxLength={10}
                  editable={!isSubmitting}
                />
              </View>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.label}>Profile Photo * (For Overlay)</Text>
              <TouchableOpacity style={styles.inputWrapper} onPress={handleFileInputImage} disabled={isSubmitting}>
                <Text style={[styles.input, { color: image ? '#333' : '#999' }]}>
                  {image ? 'Photo Selected ✓ (Ready for overlay)' : 'Select Photo for overlay...'}
                </Text>
                <Text style={styles.cameraIcon}>📷</Text>
              </TouchableOpacity>

              {image && (
                <View style={styles.imagePreviewContainer}>
                  <Image source={{ uri: image }} style={styles.imagePreview} />
                  <TouchableOpacity
                    style={styles.removeImageButton}
                    onPress={() => {
                      setImage(null);
                      AsyncStorage.removeItem('image');
                    }}
                    disabled={isSubmitting}
                  >
                    <Text style={styles.removeImageText}>✕</Text>
                  </TouchableOpacity>
                  <Text style={styles.overlayNote}>This image will be processed with overlay</Text>
                </View>
              )}
            </View>

            <View style={styles.consentContainer}>
              <Text style={styles.consentText}>
                I have been contacted to participate in{' '}
                <Text style={styles.bold}>Diabetes Neuropathy Awareness Week</Text>{' '}
                to spread a message regarding neuropathy awareness.
                {'\n\n'}
                I understand that as a process of creating content for the neuropathy awareness video, my personal
                details and profile image will be collected and processed using advanced video processing technology
                with overlay generation.
                {'\n\n'}
                I consent to my profile image being processed with overlay for the video along with my name,
                speciality, and contact information for the first 5 seconds.
                {'\n\n'}
                I have read and understood the data privacy terms & conditions of Dr. Reddy's at{' '}
                <Text style={styles.link} onPress={() => Linking.openURL('https://www.drreddys.com')}>
                  Dr. Reddy's Laboratories
                </Text>.
                {'\n\n'}
                I hereby provide my consent for collection of my personal details and video processing with overlay
                technology for the first 5 seconds of the video.
              </Text>

              <View style={styles.checkboxContainer}>
                <TouchableOpacity
                  style={[styles.checkbox, isConsentGiven && styles.checkboxChecked]}
                  onPress={() => !isSubmitting && setIsConsentGiven(!isConsentGiven)}
                  disabled={isSubmitting}
                >
                  {isConsentGiven && <Text style={styles.checkmark}>✓</Text>}
                </TouchableOpacity>
                <Text style={styles.checkboxLabel}>I agree and provide my consent for overlay processing.</Text>
              </View>
            </View>

            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={[styles.submitButton, (!isConsentGiven || isSubmitting) && styles.submitButtonDisabled]}
                onPress={handleFormSubmit}
                disabled={!isConsentGiven || isSubmitting}
              >
                <Text style={styles.submitButtonText}>
                  {isSubmitting ? 'Processing Video...' : 'Generate Video with Overlay'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.clearCacheButton} onPress={clearCache} disabled={isSubmitting}>
                <Text style={styles.clearCacheButtonText}>Clear Cache</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>

      <Modal visible={showLanguageModal} transparent={true} animationType="slide" onRequestClose={() => setShowLanguageModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Language</Text>
              <TouchableOpacity style={styles.closeButton} onPress={() => setShowLanguageModal(false)}>
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>
            </View>

            <FlatList
              data={language}
              renderItem={renderLanguageItem}
              keyExtractor={(item) => item.id.toString()}
              style={styles.languageList}
            />
          </View>
        </View>
      </Modal>

      {image && docName && speciality && phone && (
        <FrameGenerator
          ref={frameGeneratorRef}
          profileImageUri={image}
          doctorDetails={{
            name: docName,
            speciality: speciality,
            phone: phone,
          }}
        />
      )}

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
    marginBottom: 20,
  },
  statusContainer: {
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    padding: 12,
    marginBottom: 20,
  },
  statusText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    fontWeight: '500',
  },
  processingStatus: {
    fontSize: 12,
    color: '#522E90',
    textAlign: 'center',
    marginTop: 4,
    fontStyle: 'italic',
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
  dropdownIcon: {
    fontSize: 12,
    color: '#666',
    marginLeft: 8,
  },
  cameraIcon: {
    fontSize: 18,
    marginLeft: 8,
  },
  imagePreviewContainer: {
    marginTop: 10,
    alignItems: 'center',
    position: 'relative',
  },
  imagePreview: {
    width: 100,
    height: 100,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#522E90',
  },
  removeImageButton: {
    position: 'absolute',
    top: -5,
    right: '40%',
    backgroundColor: '#ff4444',
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeImageText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  overlayNote: {
    fontSize: 12,
    color: '#522E90',
    marginTop: 5,
    fontStyle: 'italic',
    textAlign: 'center',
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
  buttonContainer: {
    gap: 10,
  },
  submitButton: {
    backgroundColor: '#522E90',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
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
  clearCacheButton: {
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  clearCacheButtonText: {
    color: '#666',
    fontSize: 14,
    fontWeight: '500',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderRadius: 15,
    padding: 20,
    width: '80%',
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#522E90',
  },
  closeButton: {
    backgroundColor: '#f0f0f0',
    borderRadius: 15,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    fontSize: 16,
    color: '#666',
  },
  languageList: {
    maxHeight: 400,
  },
  languageItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  languageItemText: {
    fontSize: 16,
    color: '#333',
  },
  selectedIcon: {
    fontSize: 16,
    color: '#522E90',
    fontWeight: 'bold',
  },
});