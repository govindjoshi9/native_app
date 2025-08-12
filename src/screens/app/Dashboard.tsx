import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    TouchableOpacity,
    ScrollView,
    StyleSheet,
    Platform,
    SafeAreaView,
    PermissionsAndroid
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Toast from 'react-native-toast-message';
import AsyncStorage from '@react-native-async-storage/async-storage';
import RNFS from 'react-native-fs';
// import CameraRoll from '@react-native-camera-roll/camera-roll';  
import LinearGradient from 'react-native-linear-gradient';
import { getData } from '@/controller/DoctorDetail.controller';
import { StackNavigationProp } from '@react-navigation/stack';

type Doctor = {
    doc_name: string;
    speciality: string;
    phone: string;
    video_url: string | null;
};

type RootStackParamList = {
    login: undefined;
    Dashboard: undefined;
    ConsentPage: undefined;
};

type NavigationProp = StackNavigationProp<RootStackParamList>;

export default function Dashboard() {
    const navigation = useNavigation<NavigationProp>();
    const [historyData, setHistoryData] = useState<Doctor[]>([]);
    const [userName, setUserName] = useState<string | null>(null);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const user_name = await AsyncStorage.getItem('user_name');
                if (!user_name) {
                    Toast.show({
                        type: 'error',
                        text1: 'Error',
                        text2: 'User not found! Please log in again.',
                    });
                    navigation.replace('login');
                    return;
                }
                setUserName(user_name);

                Toast.show({
                    type: 'info',
                    text1: 'Please wait...',
                    autoHide: false,
                });

                const res = await getData(user_name);

                Toast.hide();
                if (res.status === 200) {
                    Toast.show({
                        type: 'success',
                        text1: 'Success',
                        text2: res.data.message,
                    });
                    setHistoryData(res.data.data);
                } else {
                    Toast.show({
                        type: 'error',
                        text1: 'Error',
                        text2: res.data.message || 'Unexpected response from server',
                    });
                }
            } catch (error: any) {
                Toast.hide();
                console.error('Dashboard error:', error);
                Toast.show({
                    type: 'error',
                    text1: 'Error',
                    text2: error?.response?.data?.message || 'Request failed. Please try again.',
                });
            }
        };

        fetchData();
    }, [navigation]);

    const handleNew = () => {
        navigation.navigate('ConsentPage');
    };

    const requestAndroidPermission = async () => {
        try {
            const granted = await PermissionsAndroid.request(
                PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
                {
                    title: 'Storage Permission',
                    message: 'App needs access to your storage to save videos',
                    buttonNeutral: 'Ask Me Later',
                    buttonNegative: 'Cancel',
                    buttonPositive: 'OK',
                }
            );
            return granted === PermissionsAndroid.RESULTS.GRANTED;
        } catch (err) {
            console.warn(err);
            return false;
        }
    };

    const handleDownload = async (url: string, fileName: string) => {
        try {
            const modifiedUrl = url.replace('generated', 'video_url');
            const downloadURL = `https://videors-api.apps2.scivision.in${modifiedUrl}`;
            const localPath = `${RNFS.DownloadDirectoryPath}/${fileName}`;

            if (Platform.OS === 'android') {
                const hasPermission = await requestAndroidPermission();
                if (!hasPermission) {
                    Toast.show({
                        type: 'error',
                        text1: 'Permission denied',
                        text2: 'Cannot save video without storage permission',
                    });
                    return;
                }
            }

            await RNFS.downloadFile({
                fromUrl: downloadURL,
                toFile: localPath,
            }).promise;

            const fileExists = await RNFS.exists(localPath);
            if (!fileExists) {
                Toast.show({
                    type: 'error',
                    text1: 'File not found',
                    text2: 'Downloaded video file does not exist',
                });
                return;
            }

            // await CameraRoll.save('file://' + localPath, { type: 'video' });

            Toast.show({
                type: 'success',
                text1: 'Success',
                text2: `Video saved: ${fileName}`,
            });
        } catch (error) {
            console.error('Download error:', error);
            Toast.show({
                type: 'error',
                text1: 'Error',
                text2: 'Failed to download video.',
            });
        }
    };


    return (
        <SafeAreaView style={{ flex: 1 }}>
            <LinearGradient colors={['#522E90', '#e3dcee', '#b9b3b7']} style={styles.container}>
                <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
                    <View style={styles.contentContainer}>
                        <TouchableOpacity style={styles.newVideoButton} onPress={handleNew}>
                            <Text style={styles.newVideoButtonText}>Generate New Video</Text>
                        </TouchableOpacity>

                        <View style={styles.cardList}>
                            {historyData.map((doctor, idx) => {
                                const modifiedUrl = doctor.video_url
                                    ? doctor.video_url.replace('generated', 'video_url')
                                    : null;
                                const downloadURL = modifiedUrl
                                    ? `https://videors-api.apps2.scivision.in${modifiedUrl}`
                                    : null;

                                return (
                                    <View key={idx} style={styles.card}>
                                        <View style={styles.cardHeader}>
                                            <Text style={styles.cardTitle}>
                                                Dr. {doctor.doc_name.replace(/Dr\.?|DR\.?/i, '').trim()}
                                            </Text>
                                        </View>
                                        <View style={styles.cardContent}>
                                            <Text style={styles.cardText}>Speciality: {doctor.speciality}</Text>
                                            <Text style={styles.cardText}>Phone: {doctor.phone}</Text>
                                            {downloadURL && (
                                                <TouchableOpacity
                                                    style={styles.downloadButton}
                                                    onPress={() =>
                                                        handleDownload(downloadURL, `Dr_${doctor.doc_name}_video.mp4`)
                                                    }
                                                >
                                                    <Text style={styles.downloadButtonText}>Download Video</Text>
                                                </TouchableOpacity>
                                            )}
                                        </View>
                                    </View>
                                );
                            })}
                        </View>
                    </View>
                </ScrollView>
            </LinearGradient>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    scrollContainer: { flexGrow: 1, padding: 20 },
    contentContainer: {
        backgroundColor: '#fff',
        borderTopWidth: 4,
        borderTopColor: '#522E90',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        shadowColor: '#000',
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 3,
        padding: 20,
        marginBottom: 20,
    },
    newVideoButton: {
        backgroundColor: '#522E90',
        borderRadius: 20,
        padding: 16,
        alignItems: 'center',
        marginBottom: 20,
    },
    cardList: {
        // For example:
        marginTop: 10,
    },
    newVideoButtonText: { color: '#fff', fontSize: 16, fontWeight: '500' },
    card: {
        backgroundColor: '#fff',
        borderRadius: 12,
        marginBottom: 20,
        shadowColor: '#000',
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 3,
    },
    cardHeader: {
        padding: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#e5e7eb',
    },
    cardTitle: { fontSize: 18, fontWeight: '600', color: '#522E90' },
    cardContent: { padding: 16 },
    cardText: { fontSize: 14, color: '#4b5563', marginBottom: 8 },
    downloadButton: {
        backgroundColor: '#522E90',
        borderRadius: 10,
        padding: 12,
        alignItems: 'center',
        marginTop: 10,
    },
    downloadButtonText: { color: '#fff', fontSize: 14, fontWeight: '500' },
});