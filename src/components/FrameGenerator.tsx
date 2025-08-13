import React, { forwardRef, useImperativeHandle } from 'react';
import { View, Image, Text, StyleSheet, ImageBackground } from 'react-native';
import ViewShot from 'react-native-view-shot';

export type FrameGeneratorRef = {
  captureFrame: () => Promise<string>;
};

interface Props {
  profileImageUri: string;
  doctorDetails: {
    name: string;
    speciality: string;
    phone: string;
  };
}

const FrameGenerator = forwardRef<FrameGeneratorRef, Props>((props, ref) => {
  const { profileImageUri, doctorDetails } = props;
  const viewRef = React.useRef<View>(null);

  useImperativeHandle(ref, () => ({
    captureFrame: async () => {
      if (viewRef.current) {
        return await ViewShot.captureRef(viewRef.current, {
          format: 'png',
          quality: 1.0,
          result: 'tmpfile',
        });
      }
      throw new Error('View not ready for capture');
    },
  }));

  return (
    <View ref={viewRef} style={styles.container} collapsable={false}>
      <ImageBackground
        source={require('../assets/images/photo.png')}
        style={styles.bg}
        resizeMode="cover">
        <Image
          source={{ uri: profileImageUri.replace(/^file:\/\//, '') }}
          style={styles.profile}
          resizeMode="cover"
        />
        <View style={styles.textContainer}>
          <Text style={styles.name}>Dr. {doctorDetails.name}</Text>
          <Text style={styles.speciality}>{doctorDetails.speciality}</Text>
          <Text style={styles.phone}>{doctorDetails.phone}</Text>
        </View>
      </ImageBackground>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    width: 1920,
    height: 1080,
    position: 'absolute',
    left: -9999,
    top: -9999,
  },
  bg: {
    width: 1920,
    height: 1080,
  },
  profile: {
    position: 'absolute',
    left: 148,
    top: 136,
    width: 586,
    height: 838,
    borderRadius: 280,
  },
  textContainer: {
    position: 'absolute',
    left: 840,
    top: 525,
  },
  name: {
    fontFamily: 'Inter-Bold',
    fontSize: 56,
    color: '#FFFFFF',
    lineHeight: 56 * 1.3,
    marginBottom: 5,
  },
  speciality: {
    fontFamily: 'Inter-Medium',
    fontSize: 36,
    color: '#FFFFFF',
    lineHeight: 36 * 1.3,
    marginBottom: 5,
  },
  phone: {
    fontFamily: 'Inter-Regular',
    fontSize: 34,
    color: '#FFFFFF',
    lineHeight: 34 * 1.3,
  },
});

export default FrameGenerator;