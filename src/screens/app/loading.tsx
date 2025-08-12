import React from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Linking } from 'react-native';
import { useRouter, useLocalSearchParams, useNavigation } from 'expo-router';
import Toast from 'react-native-toast-message';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StackNavigationProp } from '@react-navigation/stack';

type RootStackParamList = {
  Dashboard: undefined;
  ConsentPage: undefined;
  AddDetails: undefined;
  WithoutConsent: undefined;
  loading: { links: { language: string; url: string }[] };
};
type NavigationProp = StackNavigationProp<RootStackParamList>;

export default function Loading() {
  const router = useRouter();
  const navigation = useNavigation<NavigationProp>();

  const { links } = useLocalSearchParams<{ links: any }>();

  let parsedLinks: { language: string; url: string }[] = [];

  if (typeof links === 'string') {
    try {
      parsedLinks = JSON.parse(links);
    } catch (e) {
      console.error('Invalid JSON passed in `links` param:', e);
    }
  } else if (typeof links === 'object' && Array.isArray(links)) {
    parsedLinks = links;
  }


  const handleOpenVideo = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Unable to open video. Please check if it exists.',
      });
    }
  };

  return (
    <LinearGradient colors={['#522E90', '#e3dcee', '#b9b3b7']} style={styles.container}>
      <View style={styles.headerContainer}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.push('/AddDetails')}
        >
          <Ionicons name="chevron-back" size={30} color="#000" />
        </TouchableOpacity>
        <Text style={styles.title}>Generated Videos</Text>
      </View>
      <FlatList
        data={parsedLinks}
        keyExtractor={(item, index) => item.language + index}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.videoItem}
            onPress={() => handleOpenVideo(item.url)}
          >
            <Text style={styles.videoText}>{item.language} Video</Text>
          </TouchableOpacity>
        )}
        contentContainerStyle={styles.listContainer}
      />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 40,
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  backButton: {
    marginRight: 10,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  listContainer: {
    paddingHorizontal: 20,
  },
  videoItem: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    marginBottom: 10,
    elevation: 3,
  },
  videoText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
  },
});