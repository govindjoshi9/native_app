import axios from 'axios';
import { SignInResponse } from '../types/auth';
// import Config from 'react-native-config';

export const signIn = async (username: number, password: number): Promise<SignInResponse> => {
  try {
    // console.log('Attempting sign-in with:', { username, password });
    const response = await axios.post('http://192.168.0.131:5000/api/v1/auth/signIn', {
      username,
      password,
    }, { timeout: 10000 });
    // console.log('Sign-in response:', response.data);
    return response;
  } catch (error: any) {
    console.error('Sign-in error:', {
      message: error.message,
      code: error.code,
      config: error.config,
      response: error.response?.data,
    });
    throw error;
  }
};