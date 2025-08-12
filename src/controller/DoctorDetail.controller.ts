import axios from 'axios';
const API =  'http://192.168.0.131:5000/api/v1'; 
export const getData = async (user_name: string) => {
  try {
    const response = await axios.get(`${API}/get-doctor?user_name=${user_name}`, {
      timeout: 10000,
    });
    return response;
  } catch (error) {
    throw error;
  }
};

export const addDataWithoutConsent = async (data: { empId: string; language: string }) => {
  try {
    const response = await axios.post(
      `${API}/insert-without-consent`, // Emulator
      // `{API}/insert-without-consent`, // Physical device
      data,
      { timeout: 10000 }
    );
    return response;
  } catch (error) {
    throw error;
  }
};

export const addData = async (form: FormData) => {
  try {
    const response = await axios.post(
      `${API}/add-data`, // Emulator
      // `${API}/add-data`, // Physical device
      form,
      {
        headers: { 'Content-Type': 'multipart/form-data' },
      }
    );
    return response;
  } catch (error) {
    throw error;
  }
};

