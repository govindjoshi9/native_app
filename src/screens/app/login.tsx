import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { StyleSheet, View, Text, TextInput, TouchableOpacity, Image, ScrollView } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import Toast from 'react-native-toast-message';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Icon from 'react-native-vector-icons/Ionicons';
import { signIn } from '@/controller/auth.controller';
import { SignInResponse } from '@/types/auth';

export default function Login() {
  const navigation = useNavigation<any>();
  const [username, setUsername] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [isLoading, setIsLoading] = React.useState(false);

  const handleFormSubmit = async () => {
    if (isLoading) return;
    if (!username || !password) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Provide username & password',
      });
      return;
    }

    setIsLoading(true);
    try {
      Toast.show({
        type: 'info',
        text1: 'Please wait...',
        autoHide: false,
      });

      const res = await signIn(Number(username), Number(password)) as SignInResponse;

      Toast.hide();
      if (res.status === 200) {
        Toast.show({
          type: 'success',
          text1: 'Success',
          text2: res.data.message,
        });

        const emp_id = res.data.data.emp_id;
        await AsyncStorage.setItem('user_name', username);
        await AsyncStorage.setItem('emp_id', String(emp_id));

        navigation.navigate('Dashboard');
      } else {
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: res.data.message || 'Unexpected response from server',
        });
      }
    } catch (error: any) {
      Toast.hide();
      const message =
        error.code === 'ECONNABORTED'
          ? 'Request timed out. Please check your network and try again.'
          : error?.response?.data?.message ||
            'Network error. Please check your connection and try again.';
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: message,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <LinearGradient colors={['#522E90', '#e3dcee', '#b9b3b7']} style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.loginContainer}>
          <View style={styles.logoContainer}>
            <Image
              style={styles.drlLogo}
              source={require('../../assets/images/drl-logo.png')}
            />
          </View>

          <Text style={styles.title}>Login</Text>

          <View style={styles.formContainer}>
            <Text style={styles.label}>Username</Text>
            <View style={styles.inputContainer}>
              <Icon name="person-outline" size={24} color="#522E90" style={styles.icon} />
              <TextInput
                style={styles.input}
                placeholder="Write Username here..."
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                keyboardType="numeric"
              />
            </View>

            <Text style={styles.label}>Password</Text>
            <View style={styles.inputContainer}>
              <Icon name="key-outline" size={24} color="#522E90" style={styles.icon} />
              <TextInput
                style={styles.input}
                placeholder="Write Password here..."
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                keyboardType="numeric"
              />
            </View>

            <TouchableOpacity
              style={[styles.loginButton, isLoading && styles.loginButtonDisabled]}
              onPress={handleFormSubmit}
              disabled={isLoading}
            >
              <Text style={styles.loginButtonText}>{isLoading ? 'Logging in...' : 'Login'}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.bottomLogoContainer}>
            {/* <Image
              style={styles.nawLogo}
              source={require('../../assets/images/naw-logo.png')}
            /> */}
          </View>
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
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  loginContainer: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  drlLogo: {
    width: 250,
    aspectRatio: 1,
    resizeMode: 'contain',
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
    color: '#522E90',
    textAlign: 'center',
    marginBottom: 24,
  },
  formContainer: {
    marginBottom: 20,
  },
  label: {
    color: '#522E90',
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 15,
    marginBottom: 16,
  },
  icon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    padding: 0,
    color: '#000',
  },
  loginButton: {
    backgroundColor: '#522E90',
    borderRadius: 20,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  loginButtonDisabled: {
    backgroundColor: '#6d4bb9',
    opacity: 0.6,
  },
  loginButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '500',
  },
  bottomLogoContainer: {
    alignItems: 'center',
    marginTop: 20,
  },
  nawLogo: {
    width: 200,
    aspectRatio: 1,
    resizeMode: 'contain',
  },
});
