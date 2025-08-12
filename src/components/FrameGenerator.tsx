import React, { useRef, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';
import { captureRef } from 'react-native-view-shot';

interface FrameGeneratorProps {
  backgroundImage: string;
  profileImage: string;
  name: string;
  speciality: string;
  phone: string;
  onFrameGenerated: (framePath: string) => void;
}

const FrameGenerator: React.FC<FrameGeneratorProps> = ({
  backgroundImage,
  profileImage,
  name,
  speciality,
  phone,
  onFrameGenerated
}) => {
  const webViewRef = useRef<WebView>(null);
  const containerRef = useRef<View>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <style>
        @font-face {
          font-family: 'Inter';
          src: url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap');
        }
        * {
          font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif;
        }
        body {
          margin: 0;
          padding: 0;
          width: 1920px;
          height: 1080px;
          overflow: hidden;
        }
        .frame-container {
          width: 1920px;
          height: 1080px;
          position: relative;
          font-family: Inter, sans-serif;
          overflow: hidden;
        }
        .bg-image {
          position: absolute;
          width: 1920px;
          height: 1080px;
          top: 0;
          left: 0;
          z-index: -1;
        }
        .profile-image {
          position: absolute;
          width: 586px;
          height: 838px;
          top: 136px;
          left: 148px;
          border-radius: 280px;
          object-fit: cover;
          object-position: center;
          z-index: 2;
        }
        .text-overlay {
          position: absolute;
          top: 525px;
          left: 840px;
          color: #FFFFFF;
          font-weight: 700;
          line-height: 1.3;
        }
        .name {
          font-size: 56px;
          margin: 0;
          text-shadow: 2px 2px 4px rgba(0,0,0,0.5);
        }
        .speciality {
          font-size: 36px;
          margin: 5px 0;
          text-shadow: 2px 2px 4px rgba(0,0,0,0.5);
        }
        .phone {
          font-size: 34px;
          margin: 0;
          text-shadow: 2px 2px 4px rgba(0,0,0,0.5);
        }
      </style>
    </head>
    <body>
      <div class="frame-container">
        <img src="${backgroundImage}" class="bg-image" crossorigin="anonymous" />
        <img src="${profileImage}" class="profile-image" />
        <div class="text-overlay">
          <p class="name">Dr. ${name}</p>
          <p class="speciality">${speciality}</p>
          <p class="phone">${phone}</p>
        </div>
      </div>
    </body>
    </html>
  `;

  const handleLoad = () => {
    setIsLoaded(true);
    // Wait a bit for images to load, then capture
    setTimeout(() => {
      captureFrame();
    }, 1000);
  };

  const captureFrame = async () => {
    try {
      if (containerRef.current && isLoaded) {
        const result = await captureRef(containerRef, {
          format: 'png',
          quality: 1,
          result: 'tmpfile',
          fileName: 'frame'
        });
        
        onFrameGenerated(result);
      }
    } catch (error) {
      console.error('Error capturing frame:', error);
    }
  };

  return (
    <View ref={containerRef} style={styles.container}>
      <WebView
        ref={webViewRef}
        source={{ html: htmlContent }}
        style={styles.webview}
        onLoad={handleLoad}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        startInLoadingState={true}
        scalesPageToFit={false}
        scrollEnabled={false}
        bounces={false}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: 1920,
    height: 1080,
    overflow: 'hidden',
    position: 'absolute',
    top: -9999, // Hide off-screen
  },
  webview: {
    width: 1920,
    height: 1080,
    backgroundColor: 'transparent',
  },
});

export default FrameGenerator; 