import RNFS from 'react-native-fs';
import { PermissionsAndroid, Platform } from 'react-native';
import { CameraRoll } from '@react-native-camera-roll/camera-roll';
import { FFmpegKit, ReturnCode } from 'react-native-ffmpeg-wrapper';

const VIDEO_CONFIG = {
  FRAME_WIDTH: 1920,
  FRAME_HEIGHT: 1080,
  PROFILE_WIDTH: 586,
  PROFILE_HEIGHT: 838,
  PROFILE_X: 148,
  PROFILE_Y: 136,
  OVERLAY_DURATION: 5,
};

interface DoctorDetails {
  name: string;
  speciality: string;
  phone: string;
}

const requestAllPermissions = async (): Promise<boolean> => {
  if (Platform.OS !== 'android') {
    return true;
  }

  try {
    console.log('🔐 Requesting Android permissions...');
    const androidVersion = Platform.Version as number;
    console.log('📱 Android version:', androidVersion);

    let permissions: string[] = [];

    if (androidVersion >= 33) {
      permissions = [
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES,
        PermissionsAndroid.PERMISSIONS.READ_MEDIA_VIDEO,
        PermissionsAndroid.PERMISSIONS.CAMERA,
      ];
    } else if (androidVersion >= 23) {
      permissions = [
        PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
        PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
        PermissionsAndroid.PERMISSIONS.CAMERA,
      ];
    } else {
      return true;
    }

    console.log('📋 Requesting permissions:', permissions);

    const results: { [key: string]: string } = {};
    for (const permission of permissions) {
      try {
        console.log(`🔑 Requesting: ${permission}`);
        const result = await PermissionsAndroid.request(permission, {
          title: 'VideoRx Permissions',
          message: 'VideoRx needs access to your camera and storage to create personalized videos with overlay.',
          buttonNeutral: 'Ask Me Later',
          buttonNegative: 'Cancel',
          buttonPositive: 'OK',
        });
        results[permission] = result;
        console.log(`✅ ${permission}: ${result}`);
      } catch (error) {
        console.error(`❌ Error requesting ${permission}:`, error);
        results[permission] = PermissionsAndroid.RESULTS.DENIED;
      }
    }

    const allGranted = Object.values(results).every(
      (result) => result === PermissionsAndroid.RESULTS.GRANTED
    );

    console.log('🎯 All permissions granted:', allGranted);
    return allGranted;
  } catch (error) {
    console.error('❌ Permission request error:', error);
    return false;
  }
};

export const processVideoWithFFmpeg = async (
  videoUrl: string,
  profileImageUri: string,
  doctorDetails: DoctorDetails,
  language: string,
  frameImageUri: string
): Promise<string> => {
  let tempDir = '';

  try {
    console.log('🎬 Starting video processing with FFmpeg...');
    console.log('📝 Doctor details:', doctorDetails);
    console.log('🖼️ Profile image:', profileImageUri);
    console.log('🎞️ Video URL:', videoUrl);
    console.log('🎨 Frame image:', frameImageUri);

    const hasPermissions = await requestAllPermissions();
    if (!hasPermissions) {
      throw new Error('Required permissions not granted');
    }

    tempDir = `${RNFS.DocumentDirectoryPath}/videorx_ffmpeg_${Date.now()}`;
    await RNFS.mkdir(tempDir);
    console.log('📁 Created temp directory:', tempDir);

    const localVideoPath = `${tempDir}/original_${language}.mp4`;
    console.log('📥 Downloading original video...');

    const downloadResult = await RNFS.downloadFile({
      fromUrl: videoUrl,
      toFile: localVideoPath,
      progressDivider: 10,
      progress: (res) => {
        const progress = (res.bytesWritten / res.contentLength) * 100;
        console.log(`📊 Download progress: ${Math.round(progress)}%`);
      },
    }).promise;

    if (downloadResult.statusCode !== 200) {
      throw new Error(`Failed to download video: HTTP ${downloadResult.statusCode}`);
    }

    const videoExists = await RNFS.exists(localVideoPath);
    if (!videoExists) {
      throw new Error('Downloaded video file not found');
    }

    const videoStats = await RNFS.stat(localVideoPath);
    console.log(`✅ Original video downloaded: ${Math.round(videoStats.size / 1024 / 1024 * 100) / 100} MB`);

    const cleanProfileImageUri = profileImageUri.replace(/^file:\/\//, '');
    const cleanFrameImageUri = frameImageUri.replace(/^file:\/\//, '');

    if (!(await RNFS.exists(cleanProfileImageUri))) {
      throw new Error(`Profile image not found at ${cleanProfileImageUri}`);
    }
    if (!(await RNFS.exists(cleanFrameImageUri))) {
      throw new Error(`Frame image not found at ${cleanFrameImageUri}`);
    }

    const outputVideoPath = `${tempDir}/videorx_overlay_${doctorDetails.name.replace(/\s/g, '_')}_${language}_${Date.now()}.mp4`;

    const command = `-i "${localVideoPath}" -i "${cleanFrameImageUri}" ` +
    `-filter_complex "[1:v]scale=400:-1[frame];` +  // Scale frame to 400px width, maintain aspect ratio
    `[0:v][frame]overlay=${VIDEO_CONFIG.PROFILE_X}:${VIDEO_CONFIG.PROFILE_Y}:` +
    `enable='between(t,0,${VIDEO_CONFIG.OVERLAY_DURATION})'[v]" ` +
    `-map "[v]" -map 0:a -c:a copy -preset ultrafast -y "${outputVideoPath}"`;
    console.log('Executing FFmpeg command:', command);

    const session = await FFmpegKit.execute(command);
    const returnCode = await session.getReturnCode();
    const logs = await session.getLogs();
    console.log('FFmpeg logs:', logs);

    if (ReturnCode.isSuccess(returnCode)) {
      console.log('✅ FFmpeg processing successful');
    } else if (ReturnCode.isCancel(returnCode)) {
      throw new Error('FFmpeg processing cancelled');
    } else {
      console.error('❌ FFmpeg failed:', logs);
      throw new Error(`FFmpeg processing failed with code ${returnCode}`);
    }

    const outputExists = await RNFS.exists(outputVideoPath);
    if (!outputExists) {
      throw new Error('Processed video not created');
    }

    const outputStats = await RNFS.stat(outputVideoPath);
    console.log(`✅ Processed video: ${Math.round(outputStats.size / 1024 / 1024 * 100) / 100} MB`);

    return outputVideoPath;
  } catch (error: any) {
    console.error('❌ Video processing failed:', error);

    if (tempDir) {
      await RNFS.unlink(tempDir).catch(console.warn);
    }

    throw error;
  }
};

export const saveVideoToGalleryWithFFmpeg = async (videoPath: string): Promise<void> => {
  try {
    console.log('💾 Saving processed video to gallery...');

    const hasPermissions = await requestAllPermissions();
    if (!hasPermissions) {
      throw new Error('Gallery permissions not granted');
    }

    const result = await CameraRoll.save(videoPath, {
      type: 'video',
      album: 'VideoRx With Overlay',
    });

    console.log('✅ Video saved to gallery:', result);
  } catch (error) {
    console.error('❌ Error saving video:', error);
    throw error;
  }
};

export const testVideoDownloadWithFFmpeg = async (url: string): Promise<boolean> => {
  try {
    console.log('🧪 Testing video download...');
    const testPath = `${RNFS.CachesDirectoryPath}/test_ffmpeg_video_${Date.now()}.mp4`;

    const result = await RNFS.downloadFile({
      fromUrl: url,
      toFile: testPath,
    }).promise;

    if (result.statusCode === 200) {
      const exists = await RNFS.exists(testPath);
      if (exists) {
        const stats = await RNFS.stat(testPath);
        await RNFS.unlink(testPath);
        return stats.size > 0;
      }
    }

    return false;
  } catch (error) {
    console.error('❌ Video download test failed:', error);
    return false;
  }
};

export const clearCacheWithFFmpeg = async (): Promise<void> => {
  try {
    const documentsDir = RNFS.DocumentDirectoryPath;
    const cacheDir = RNFS.CachesDirectoryPath;

    const docFiles = await RNFS.readDir(documentsDir);
    const videoFiles = docFiles.filter((file) =>
      file.name.startsWith('videorx_ffmpeg_') ||
      file.name.startsWith('videorx_') ||
      file.name.includes('overlay') ||
      file.name.includes('frame')
    );

    for (const file of videoFiles) {
      try {
        await RNFS.unlink(file.path);
        console.log('🗑️ Deleted:', file.name);
      } catch (deleteError) {
        console.warn('Could not delete file:', file.name);
      }
    }

    const cacheFiles = await RNFS.readDir(cacheDir);
    const tempFiles = cacheFiles.filter((file) =>
      file.name.includes('videorx_') ||
      file.name.includes('test_ffmpeg_video_') ||
      file.name.includes('frame_') ||
      file.name.endsWith('.mp4') ||
      file.name.endsWith('.png') ||
      file.name.endsWith('.jpg') ||
      file.name.endsWith('.json')
    );

    for (const file of tempFiles) {
      try {
        await RNFS.unlink(file.path);
      } catch (deleteError) {
        console.warn('Could not delete cache file:', file.name);
      }
    }

    console.log('✅ Cache cleared');
  } catch (error) {
    console.warn('Could not clear cache:', error);
  }
};

export const isFFmpegAvailable = async (): Promise<boolean> => {
  try {
    const session = await FFmpegKit.execute('-version');
    const returnCode = await session.getReturnCode();
    return ReturnCode.isSuccess(returnCode);
  } catch {
    return false;
  }
};

export const getProcessingInfoWithFFmpeg = (): string => {
  return `
Video Processing Mode: Frontend with FFmpeg Overlay

✅ Features:
- Downloads original video
- Generates overlay frame using template (photo.jpg) with ViewShot
- Overlays frame on first 5 seconds using FFmpeg
- Preserves original quality and audio
- Saves to gallery in 'VideoRx With Overlay' album
- Full frontend processing (no backend needed)

🔧 Technical Details:
- FFmpeg command for overlay
- Handles Android/iOS permissions
- Uses full-gpl for codecs
- Post-retirement setup with prebuilt binaries
`;
};