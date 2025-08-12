import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Toast from 'react-native-toast-message';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import { LinearGradient } from 'expo-linear-gradient';
import { Picker } from '@react-native-picker/picker';
import { addDataWithoutConsent } from '../controller/DoctorDetail.controller';
import { StackNavigationProp } from '@react-navigation/stack';

type RootStackParamList = {
  login: undefined;
  Dashboard: undefined;
  consent: undefined;
  addDetails: undefined;
  withoutconsent: undefined;
};

type NavigationProp = StackNavigationProp<RootStackParamList>;

const videoLinks: { [key: string]: string } = {
  Hindi: 'https://scivision.sgp1.cdn.digitaloceanspaces.com/drl_videorx/original_Hindi.mp4',
  Marathi: 'https://scivision.sgp1.cdn.digitaloceanspaces.com/drl_videorx/original_Marathi.mp4',
  Gujarati: 'https://scivision.sgp1.cdn.digitaloceanspaces.com/drl_videorx/original_Gujarati.mp4',
  Tamil: 'https://scivision.sgp1.cdn.digitaloceanspaces.com/drl_videorx/original_Tamil.mp4',
  Kannada: 'https://scivision.sgp1.cdn.digitaloceanspaces.com/drl_videorx/original_Kannada.mp4',
  Telugu: 'https://scivision.sgp1.cdn.digitaloceanspaces.com/drl_videorx/original_Telugu.mp4',
  English: 'https://scivision.sgp1.cdn.digitaloceanspaces.com/drl_videorx/original_English.mp4',
  Bengali: 'https://scivision.sgp1.cdn.digitaloceanspaces.com/drl_videorx/original_Bengali.mp4',
};

const allLanguages = [
  'Hindi', 'Marathi', 'Gujarati', 'Tamil', 'Kannada', 'Telugu', 'Malayalam', 'Bengali', 'Odia', 'Punjabi', 'English',
];

// Filter only languages with available videos
const availableLanguages = allLanguages.filter((lang) => videoLinks[lang]);

export default function WithoutConsent() {
  const navigation = useNavigation<NavigationProp>();
  const [selectedLang, setSelectedLang] = useState('');
  const [downloadProgress, setDownloadProgress] = useState(0);

  async function downloadVideo(
    url: string,
    fileUri: string,
    onProgress?: (fraction: number) => void
  ): Promise<string> {
    const downloadResumable = FileSystem.createDownloadResumable(
      url,
      fileUri,
      {},
      progressEvent => {
        if (progressEvent.totalBytesExpectedToWrite > 0 && onProgress) {
          const pct = progressEvent.totalBytesWritten / progressEvent.totalBytesExpectedToWrite;
          onProgress(pct);
          console.log(`Download progress: ${(pct * 100).toFixed(1)}%`);
        }
      }
    );

    const result: any = await downloadResumable.downloadAsync();
    return result.uri;
  }

  const handleDownload = async () => {
    if (!selectedLang) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Please select a language',
      });
      return;
    }

    const url = videoLinks[selectedLang];
    if (!url) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Video not available for the selected language.',
      });
      return;
    }

    try {
      const empId = await AsyncStorage.getItem('emp_id');
      if (!empId) {
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: 'User not found. Please log in again.',
        });
        navigation.replace('login');
        return;
      }

      Toast.show({
        type: 'info',
        text1: 'Please wait...',
        text2: 'Downloading video...',
        autoHide: false,
      });

      // Log download
      await addDataWithoutConsent({
        empId: String(empId),
        language: selectedLang,
      });

      const fileName = `original_${selectedLang}.mp4`;
      const downloadUri = FileSystem.documentDirectory + fileName;
      console.log("Downloading from:", url);
      console.log("Saving to:", downloadUri);

      const uri = await downloadVideo(url, downloadUri, pct => {
        setDownloadProgress(pct)
      });


      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Toast.hide();
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: 'Permission denied to save video to gallery.',
        });
        return;
      }

      await MediaLibrary.saveToLibraryAsync(uri);

      Toast.hide();
      Toast.show({
        type: 'success',
        text1: 'Success',
        text2: `Video saved successfully in Gallery: ${fileName}`
      }); 
    } catch (error: any) {
      Toast.hide();
      console.error('Download error:', {
        message: error.message,
        code: error.code,
        response: error.response?.data,
      });

      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error?.response?.data?.message || 'Failed to download video. Please try again.',
      });
    }
  };

  return (
    <LinearGradient colors={['#522E90', '#e3dcee', '#b9b3b7']} style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.contentContainer}>
          <Text style={styles.title}>Processed Without Consent</Text>
          <View style={styles.pickerContainer}>
            <Text style={styles.label}>Select Language</Text>
            <View style={styles.pickerWrapper}>
              <Picker
                selectedValue={selectedLang}
                onValueChange={(value) => setSelectedLang(value)}
                style={styles.picker}
              >
                <Picker.Item label="Select a language" value="" />
                {availableLanguages.map((lang, index) => (
                  <Picker.Item key={index} label={lang} value={lang} />
                ))}
                
              </Picker>
            </View>
            {downloadProgress > 0 && downloadProgress < 1 && (
                  <View style={{ marginVertical: 10 }}>
                    <Text>{`Downloading: ${(downloadProgress * 100).toFixed(1)}%`}</Text>
                    <View style={{ height: 10, backgroundColor: '#ddd', borderRadius: 5 }}>
                      <View style={{
                        width: `${downloadProgress * 100}%`,
                        height: '100%',
                        backgroundColor: '#522E90',
                        borderRadius: 5,
                      }} />
                    </View>
                  </View>
                )}
          </View>

          <TouchableOpacity style={styles.downloadButton} onPress={handleDownload}>
            <Text style={styles.downloadButtonText}>Download Video</Text>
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
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#07030d',
    textAlign: 'center',
    marginBottom: 20,
  },
  pickerContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 18,
    fontWeight: '600',
    color: '#522E90',
    marginBottom: 8,
  },
  pickerWrapper: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 20,
    overflow: 'hidden',
  },
  picker: {
    width: '100%',
    height: 50,
    color: '#374151',
  },
  downloadButton: {
    backgroundColor: '#522E90',
    borderRadius: 20,
    padding: 16,
    alignItems: 'center',
  },
  downloadButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
  },
});
