// enhancedVideoMerge.ts - COMPLETE SOLUTION WITH ACTUAL VIDEO MERGING
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import { captureRef } from 'react-native-view-shot';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { Alert, Linking } from 'react-native';
import { FFmpegKit, ReturnCode } from 'ffmpeg-kit-react-native';

export const createMergedVideo = async (
  videoUrl: string,
  profileImageUri: string,
  doctorDetails: {
    name: string;
    speciality: string;
    phone: string;
  },
  language: string,
  frameRef?: any
): Promise<{
  success: boolean;
  message: string;
  mergedVideoAsset?: any;
  instructions: string;
}> => {
  console.log('🎯 === STARTING VIDEO MERGE WITH FFMPEG ===');

  const tempDir = `${FileSystem.cacheDirectory}video_merge_${Date.now()}`;

  try {
    await FileSystem.makeDirectoryAsync(tempDir, { intermediates: true });

    // Step 1: Download original video
    console.log('📥 Downloading original video...');
    const videoPath = `${tempDir}/original_${language}.mp4`;
    
    const downloadResumable = FileSystem.createDownloadResumable(
      videoUrl,
      videoPath,
      {},
      (downloadProgress) => {
        const progress = downloadProgress.totalBytesWritten / downloadProgress.totalBytesExpectedToWrite;
        console.log(`📊 Download: ${Math.round(progress * 100)}%`);
      }
    );

    const downloadResult = await downloadResumable.downloadAsync();
    if (!downloadResult || downloadResult.status !== 200) {
      throw new Error('Video download failed');
    }
    console.log('✅ Video downloaded successfully');

    // Step 2: Create perfect overlay frame
    let overlayPath = '';
    if (frameRef?.current) {
      console.log('📸 Creating overlay frame...');
      
      const frameCapture = await captureRef(frameRef, {
        format: 'png',
        quality: 1.0,
        result: 'tmpfile',
        width: 1920,
        height: 1080
      });

      const enhancedOverlay = await manipulateAsync(
        frameCapture,
        [{ resize: { width: 1920, height: 1080 } }],
        { 
          compress: 0.95, 
          format: SaveFormat.PNG,
          base64: false
        }
      );

      overlayPath = `${tempDir}/overlay.png`;
      await FileSystem.copyAsync({
        from: enhancedOverlay.uri,
        to: overlayPath
      });
      console.log('✅ Overlay frame created');
    }

    // Step 3: Create merged video using FFmpeg
    console.log('🎬 Creating merged video with FFmpeg...');
    const mergedVideoPath = `${tempDir}/merged_video_${language}.mp4`;
    
    // FFmpeg command to overlay frame for first 5 seconds
    const ffmpegCommand = [
      '-i', videoPath,  // Input video
      '-i', overlayPath,  // Input overlay
      '-filter_complex', `[1:v]scale=1920:1080[overlay];[0:v][overlay]overlay=0:0:enable='between(t,0,5)'`,
      '-c:a', 'copy',  // Copy audio without re-encoding
      '-preset', 'medium',  // Balance between speed and quality
      '-crf', '23',  // Good quality setting
      mergedVideoPath
    ].join(' ');

    console.log('🔧 FFmpeg command:', ffmpegCommand);

    // Execute FFmpeg command
    const session = await FFmpegKit.execute(ffmpegCommand);
    const returnCode = await session.getReturnCode();

    if (ReturnCode.isSuccess(returnCode)) {
      console.log('✅ Video merged successfully with FFmpeg');
    } else {
    //   const failureStackTrace = await session.getFailureStackTrace();
    //   console.error('❌ FFmpeg failed:', failureStackTrace);
      throw new Error('Video merge failed');
    }

    // Step 4: Verify merged video exists
    const mergedVideoInfo = await FileSystem.getInfoAsync(mergedVideoPath);
    if (!mergedVideoInfo.exists) {
      throw new Error('Merged video file not created');
    }

    console.log('✅ Merged video file verified');

    // Step 5: Save to gallery with proper album
    console.log('💾 Saving merged video to gallery...');
    
    const albumName = 'VideoRx_Merged_Videos';
    
    // Create gallery asset
    const mergedVideoAsset = await MediaLibrary.createAssetAsync(mergedVideoPath);
    console.log('✅ Gallery asset created:', mergedVideoAsset.filename);

    // Create/get album and add video
    let album = await MediaLibrary.getAlbumAsync(albumName);
    if (!album) {
      album = await MediaLibrary.createAlbumAsync(albumName, mergedVideoAsset, false);
      console.log('✅ New album created:', albumName);
    } else {
      await MediaLibrary.addAssetsToAlbumAsync([mergedVideoAsset], album, false);
      console.log('✅ Video added to existing album');
    }

    // Step 6: Create success instructions
    const successInstructions = createSuccessInstructions(
      mergedVideoAsset.filename,
      doctorDetails,
      language,
      albumName
    );

    // Cleanup temp directory
    await FileSystem.deleteAsync(tempDir, { idempotent: true });
    console.log('🧹 Cleanup completed');

    console.log('🎉 === VIDEO MERGE COMPLETED SUCCESSFULLY ===');

    return {
      success: true,
      message: `✅ Perfect! ${language} video 5-second doctor frame ke saath ready hai!`,
      mergedVideoAsset,
      instructions: successInstructions
    };

  } catch (error: any) {
    console.error('❌ Video merge failed:', error);
    
    // Cleanup on error
    try {
      await FileSystem.deleteAsync(tempDir, { idempotent: true });
    } catch (cleanupError) {
      console.log('⚠️ Cleanup warning:', cleanupError);
    }

    throw new Error(`Video merge failed: ${error.message}`);
  }
};

// Alternative solution without FFmpeg (manual approach)
export const createManualMergeFiles = async (
  videoUrl: string,
  profileImageUri: string,
  doctorDetails: {
    name: string;
    speciality: string;
    phone: string;
  },
  language: string,
  frameRef?: any
): Promise<{
  success: boolean;
  message: string;
  videoAsset: any;
  overlayAsset: any;
  instructions: string;
}> => {
  console.log('🎯 === MANUAL MERGE FILES CREATION ===');

  const tempDir = `${FileSystem.cacheDirectory}manual_merge_${Date.now()}`;

  try {
    await FileSystem.makeDirectoryAsync(tempDir, { intermediates: true });

    // Download video
    console.log('📥 Downloading video...');
    const videoPath = `${tempDir}/video_${language}.mp4`;
    
    const downloadResult = await FileSystem.downloadAsync(videoUrl, videoPath);
    if (downloadResult.status !== 200) {
      throw new Error('Video download failed');
    }

    // Create overlay
    let overlayPath = '';
    if (frameRef?.current) {
      console.log('📸 Creating overlay...');
      
      const frameCapture = await captureRef(frameRef, {
        format: 'png',
        quality: 1.0,
        result: 'tmpfile',
        width: 1920,
        height: 1080
      });

      const enhancedOverlay = await manipulateAsync(
        frameCapture,
        [{ resize: { width: 1920, height: 1080 } }],
        { 
          compress: 0.95, 
          format: SaveFormat.PNG,
          base64: false
        }
      );

      overlayPath = `${tempDir}/overlay_${language}.png`;
      await FileSystem.copyAsync({
        from: enhancedOverlay.uri,
        to: overlayPath
      });
    }

    // Save both files to gallery
    console.log('💾 Saving files to gallery...');
    
    const albumName = 'VideoRx_Manual_Merge';
    
    const videoAsset = await MediaLibrary.createAssetAsync(videoPath);
    const overlayAsset = await MediaLibrary.createAssetAsync(overlayPath);

    // Create album and add both files
    let album = await MediaLibrary.getAlbumAsync(albumName);
    if (!album) {
      album = await MediaLibrary.createAlbumAsync(albumName, videoAsset, false);
      await MediaLibrary.addAssetsToAlbumAsync([overlayAsset], album, false);
    } else {
      await MediaLibrary.addAssetsToAlbumAsync([videoAsset, overlayAsset], album, false);
    }

    const instructions = createManualInstructions(
      videoAsset.filename,
      overlayAsset.filename,
      doctorDetails,
      language,
      albumName
    );

    // Cleanup
    await FileSystem.deleteAsync(tempDir, { idempotent: true });

    console.log('✅ Manual merge files ready');

    return {
      success: true,
      message: 'Files ready for manual merge in InShot',
      videoAsset,
      overlayAsset,
      instructions
    };

  } catch (error: any) {
    console.error('❌ Manual merge files creation failed:', error);
    throw error;
  }
};

const createSuccessInstructions = (
  videoFilename: string,
  doctorDetails: any,
  language: string,
  albumName: string
): string => {
  return `
🎉 MERGED VIDEO READY! 🎉

✅ FILE SAVED:
📁 Gallery → ${albumName}
🎬 Video: ${videoFilename}

📱 VIDEO DETAILS:
👨‍⚕️ Doctor: ${doctorDetails.name}
🏥 Specialty: ${doctorDetails.speciality}
📞 Phone: ${doctorDetails.phone}
🌍 Language: ${language}

⏱️ VIDEO STRUCTURE:
• 0:00-0:05: Doctor frame overlay
• 0:05-end: Original ${language} video

🚀 READY TO SHARE:
✅ Perfect professional quality
✅ Doctor details prominently displayed
✅ Ready for WhatsApp/social media
✅ No manual editing needed!

📲 FIND YOUR VIDEO:
Gallery → Albums → ${albumName}

Created: ${new Date().toLocaleString()}
  `.trim();
};

const createManualInstructions = (
  videoFilename: string,
  overlayFilename: string,
  doctorDetails: any,
  language: string,
  albumName: string
): string => {
  return `
📱 INSHOT MANUAL MERGE GUIDE

📁 FILES LOCATION:
Gallery → ${albumName}
• Video: ${videoFilename}
• Overlay: ${overlayFilename}

🎬 MERGE STEPS:

1️⃣ OPEN INSHOT:
   • InShot app open karo
   • "Video" tap karo
   • ${videoFilename} select karo

2️⃣ ADD OVERLAY:
   • Timeline me "Sticker" tap karo
   • "Album" select karo
   • ${overlayFilename} choose karo

3️⃣ POSITION OVERLAY:
   • Overlay ko full screen karo
   • Top-left corner me place karo
   • Timeline me 0:00 position set karo
   • Duration 5 seconds rakhiye

4️⃣ EXPORT:
   • Right-top "✓" tap karo
   • "Save" karo
   • HD 1080p quality select karo

🎯 RESULT: 
First 5 sec me doctor frame, 
baaki me original ${language} video!

Doctor: ${doctorDetails.name}
Specialty: ${doctorDetails.speciality}
Phone: ${doctorDetails.phone}

⏰ Total time: 2-3 minutes
✅ Professional result guaranteed!
  `.trim();
};

// Function to open gallery album
export const openVideoAlbum = async (albumName: string = 'VideoRx_Merged_Videos') => {
  try {
    Alert.alert(
      '📁 Video Location',
      `Gallery me jaiye:\nAlbums → "${albumName}"\n\nYaha aapka merged video milega!`,
      [
        { 
          text: 'Open Gallery', 
          onPress: () => {
            // Try to open gallery
            Linking.openURL('content://media/external/video/media').catch(() => {
              console.log('Gallery app not found');
            });
          }
        },
        { text: 'OK' }
      ]
    );
  } catch (error) {
    console.log('Gallery open error:', error);
  }
};

export default createMergedVideo;