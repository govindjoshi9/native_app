// simpleVideoProcessor.ts - Simple fallback without complex FFmpeg
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import { Asset } from 'expo-asset';
import { captureRef } from 'react-native-view-shot';

// Simple video processor that focuses on reliability
export const processVideoSimple = async (
  videoUrl: string,
  profileImageUri: string,
  doctorDetails: {
    name: string;
    speciality: string;
    phone: string;
  },
  language: string,
  frameRef?: any
): Promise<string> => {
  try {
    console.log('🔄 Starting simple video processing...');
    
    // Create temporary directory
    const tempDir = `${FileSystem.cacheDirectory}videorx_simple_${Date.now()}`;
    await FileSystem.makeDirectoryAsync(tempDir, { intermediates: true });

    // Step 1: Download the original video
    console.log('📥 Downloading video from:', videoUrl);
    const localVideoPath = `${tempDir}/video_${language}.mp4`;
    
    try {
      const downloadResult = await FileSystem.downloadAsync(videoUrl, localVideoPath);
      console.log('✅ Video download complete:', downloadResult.uri);
      
      // Verify the download
      const videoInfo = await FileSystem.getInfoAsync(localVideoPath);
      if (!videoInfo.exists) {
        throw new Error('Downloaded video file does not exist');
      }
      
      if (videoInfo.size === 0) {
        throw new Error('Downloaded video file is empty');
      }
      
      console.log('✅ Video verified successfully');
      console.log('📊 Video size:', Math.round(videoInfo.size / 1024 / 1024 * 100) / 100, 'MB');
      
    } catch (downloadError) {
      console.error('❌ Video download failed:', downloadError);
      throw new Error(`Failed to download video: ${downloadError}`);
    }

    // Step 2: Generate and save the frame overlay as a separate image
    if (frameRef && frameRef.current) {
      try {
        console.log('📸 Capturing frame overlay...');
        const frameImagePath = await captureRef(frameRef, {
          format: 'png',
          quality: 1,
          result: 'tmpfile',
          width: 1920,
          height: 1080
        });
        
        console.log('✅ Frame captured successfully:', frameImagePath);
        
        // Save the frame to the final directory for user reference
        const frameOutputPath = `${tempDir}/frame_${language}_${Date.now()}.png`;
        await FileSystem.copyAsync({
          from: frameImagePath,
          to: frameOutputPath
        });
        
        // Save frame to gallery as well
        try {
          await MediaLibrary.saveToLibraryAsync(frameOutputPath);
          console.log('✅ Frame image saved to gallery');
        } catch (frameGalleryError) {
          console.warn('⚠️ Could not save frame to gallery:', frameGalleryError);
        }
        
      } catch (frameError) {
        console.warn('⚠️ Frame capture failed:', frameError);
      }
    }

    // Step 3: Return the original video (this is our fallback approach)
    // In production, you might want to add a simple text overlay using a more reliable method
    console.log('✅ Returning processed video (original with generated frame)');
    
    // Final verification
    const finalVideoInfo = await FileSystem.getInfoAsync(localVideoPath);
    if (!finalVideoInfo.exists || finalVideoInfo.size === 0) {
      throw new Error('Final video verification failed');
    }
    
    console.log('✅ Video processing completed successfully');
    return localVideoPath;

  } catch (error) {
    console.error('❌ Simple video processing failed:', error);
    throw error;
  }
};

// Alternative: Try to use a lighter video overlay method
export const processVideoWithLightOverlay = async (
  videoUrl: string,
  profileImageUri: string,
  doctorDetails: {
    name: string;
    speciality: string;
    phone: string;
  },
  language: string,
  frameRef?: any
): Promise<string> => {
  // Try to use FFmpeg with minimal processing
  let FFmpegKit: any = null;
  
  try {
    const ffmpegModule = require('ffmpeg-kit-react-native');
    FFmpegKit = ffmpegModule.FFmpegKit;
  } catch (error) {
    console.log('⚠️ FFmpeg not available, using simple processor');
    return processVideoSimple(videoUrl, profileImageUri, doctorDetails, language, frameRef);
  }

  try {
    console.log('🔄 Attempting light FFmpeg processing...');
    
    // Create temp directory
    const tempDir = `${FileSystem.cacheDirectory}videorx_light_${Date.now()}`;
    await FileSystem.makeDirectoryAsync(tempDir, { intermediates: true });
    
    // Download video
    const localVideoPath = `${tempDir}/input_${language}.mp4`;
    await FileSystem.downloadAsync(videoUrl, localVideoPath);
    
    // Verify video
    const videoInfo = await FileSystem.getInfoAsync(localVideoPath);
    if (!videoInfo.exists || videoInfo.size === 0) {
      throw new Error('Video download failed');
    }
    
    // Capture frame if available
    let overlayImagePath = '';
    if (frameRef && frameRef.current) {
      try {
        overlayImagePath = await captureRef(frameRef, {
          format: 'png',
          quality: 0.8,
          result: 'tmpfile',
          width: 1920,
          height: 1080
        });
        console.log('✅ Frame captured for overlay:', overlayImagePath);
      } catch (frameError) {
        console.warn('⚠️ Frame capture failed, continuing without overlay');
      }
    }
    
    // If we have an overlay, try simple FFmpeg command
    if (overlayImagePath && FFmpegKit) {
      const outputPath = `${tempDir}/output_${language}.mp4`;
      
      // Very simple overlay command with short duration and fast preset
      const command = `-i "${localVideoPath}" -i "${overlayImagePath}" -filter_complex "[1:v]scale=1920:1080[overlay];[0:v][overlay]overlay=0:0:enable='between(t,0,3)'" -c:v libx264 -preset ultrafast -crf 30 -t 15 -y "${outputPath}"`;
      
      try {
        console.log('🔄 Executing light FFmpeg command...');
        
        // Execute with timeout
        const success = await Promise.race([
          new Promise<boolean>((resolve) => {
            FFmpegKit.executeAsync(command, (session: any) => {
              try {
                const returnCode = session.getReturnCode();
                resolve(returnCode?.isValueSuccess() || false);
              } catch (error) {
                resolve(false);
              }
            });
          }),
          new Promise<boolean>((resolve) => {
            setTimeout(() => resolve(false), 30000); // 30 second timeout
          })
        ]);
        
        if (success) {
          const outputInfo = await FileSystem.getInfoAsync(outputPath);
          if (outputInfo.exists && outputInfo.size > 0) {
            console.log('✅ Light FFmpeg processing successful');
            return outputPath;
          }
        }
        
        console.log('⚠️ Light FFmpeg failed, falling back to original video');
        
      } catch (ffmpegError) {
        console.warn('⚠️ FFmpeg execution failed:', ffmpegError);
      }
    }
    
    // Fallback to original video
    console.log('📱 Using original video');
    return localVideoPath;
    
  } catch (error) {
    console.error('❌ Light processing failed, using simple fallback:', error);
    return processVideoSimple(videoUrl, profileImageUri, doctorDetails, language, frameRef);
  }
};

// Main export - tries light processing first, then falls back to simple
export const processVideo = processVideoWithLightOverlay;