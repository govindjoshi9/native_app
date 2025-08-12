import React from 'react';
import { AuthStackParamList } from './types';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Login from  '../screens/app/login'
import Dashboard from '@/screens/app/Dashboard';
import ConsentPage from '@/screens/app/ConsentPage';
import AddDetails from '@/screens/app/AddDetails';
const Stack = createNativeStackNavigator<AuthStackParamList>();

const AuthStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }} id={undefined}>
      <Stack.Screen name="Login" component={Login} />
      <Stack.Screen name="Dashboard" component={Dashboard} />
      <Stack.Screen name="ConsentPage" component={ConsentPage} />
        {/* <Stack.Screen name="WithoutConsent component /> */}
       <Stack.Screen name="AddDetails" component={AddDetails} />
     {/* // <Stack.Screen name="loading"  /> */}

      {/* <Stack.Screen name="Login" component={Login} /> */}
      {/* <Stack.Screen name="Signup" component={Signup} />
      <Stack.Screen name="OTPVerification" component={OTPVerification} /> */}
    </Stack.Navigator>
  );
};

export default AuthStack;

