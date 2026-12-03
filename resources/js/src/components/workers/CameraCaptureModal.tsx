import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Camera,
  RefreshCw,
  Check,
  Upload,
  SwitchCamera,
  CameraOff,
  Video,
  Info,
  ExternalLink,
} from 'lucide-react';

interface CameraCaptureModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (file: File, previewUrl: string) => void;
}

export const CameraCaptureModal = ({
  isOpen,
  onClose,
  onCapture,
}: CameraCaptureModalProps) => {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedDataUrl, setCapturedDataUrl] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<{
    title: string;
    message: string;
    detail?: string;
    isPermission: boolean;
    isIpAddress?: boolean;
  } | null>(null);
  const [isInitializing, setIsInitializing] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [hasMultipleCameras, setHasMultipleCameras] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setStream(null);
  }, []);

  const startCamera = useCallback(
    async (mode: 'user' | 'environment') => {
      stopStream();
      setCameraError(null);
      setIsInitializing(true);

      const isRawIp = typeof window !== 'undefined' && window.location.hostname === '127.0.0.1';

      if (typeof window !== 'undefined' && window.isSecureContext === false) {
        setCameraError({
          title: 'Secure Context Required',
          message: 'Chrome disables camera hardware access on raw HTTP IP addresses (127.0.0.1). Please open the site using http://localhost:8002 instead.',
          detail: 'window.isSecureContext === false',
          isPermission: false,
          isIpAddress: isRawIp,
        });
        setIsInitializing(false);
        return;
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError({
          title: 'Browser Not Supported',
          message: 'Your current browser does not support in-browser camera access. You can upload a photo from your device instead.',
          isPermission: false,
          isIpAddress: isRawIp,
        });
        setIsInitializing(false);
        return;
      }

      try {
        let mediaStream: MediaStream;
        try {
          mediaStream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: mode,
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
            audio: false,
          });
        } catch {
          // Fallback to generic video if facingMode or ideal dimensions fail on Linux/desktop
          mediaStream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        }

        streamRef.current = mediaStream;
        setStream(mediaStream);

        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          videoRef.current.play().catch(() => {});
        }

        // Check if device has multiple cameras (front/rear)
        try {
          const devices = await navigator.mediaDevices.enumerateDevices();
          const videoDevices = devices.filter((d) => d.kind === 'videoinput');
          setHasMultipleCameras(videoDevices.length > 1);
        } catch {
          setHasMultipleCameras(false);
        }
      } catch (err: unknown) {
        console.error('Camera initialization error:', err);
        const error = err as Error;
        const isRawIp = typeof window !== 'undefined' && window.location.hostname === '127.0.0.1';

        if (
          error.name === 'NotAllowedError' ||
          error.name === 'PermissionDeniedError' ||
          error.message?.includes('denied')
        ) {
          setCameraError({
            title: isRawIp ? 'Origin Restricted (127.0.0.1)' : 'Camera Access Blocked',
            message: isRawIp
              ? 'Chrome frequently restricts camera access on raw IP addresses (127.0.0.1). Switching to http://localhost:8002 typically resolves this immediately.'
              : 'Camera permission was denied. Click the camera or lock icon in your browser address bar to allow access, then click "Try Again".',
            detail: error.message ? `${error.name}: ${error.message}` : error.name,
            isPermission: true,
            isIpAddress: isRawIp,
          });
        } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
          setCameraError({
            title: 'No Camera Found',
            message: 'We could not detect a connected camera. Please connect a webcam or upload a selfie file.',
            detail: error.message,
            isPermission: false,
          });
        } else {
          setCameraError({
            title: 'Camera Unavailable',
            message: error.message || 'Could not start camera feed. Please check device permissions or upload a photo.',
            detail: error.name,
            isPermission: false,
          });
        }
      } finally {
        setIsInitializing(false);
      }
    },
    [stopStream]
  );

  useEffect(() => {
    if (isOpen) {
      setCapturedDataUrl(null);
      startCamera(facingMode);
    } else {
      stopStream();
      setCapturedDataUrl(null);
      setCameraError(null);
    }

    return () => {
      stopStream();
    };
  }, [isOpen, facingMode, startCamera, stopStream]);

  // Bind video element when stream is ready
  useEffect(() => {
    if (stream && videoRef.current && !capturedDataUrl) {
      videoRef.current.srcObject = stream;
      videoRef.current.play().catch(() => {});
    }
  }, [stream, capturedDataUrl]);

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video) return;

    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Mirror user-facing camera so output matches preview
    if (facingMode === 'user') {
      ctx.translate(width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, width, height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    setCapturedDataUrl(dataUrl);
    stopStream();
  };

  const handleRetake = () => {
    setCapturedDataUrl(null);
    startCamera(facingMode);
  };

  const handleToggleCamera = () => {
    const nextMode = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(nextMode);
  };

  const handleConfirm = () => {
    if (!capturedDataUrl) return;

    const arr = capturedDataUrl.split(',');
    const mimeMatch = arr[0].match(/:(.*?);/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
      u8arr[n] = bstr.charCodeAt(n);
    }
    const blob = new Blob([u8arr], { type: mime });
    const file = new File([blob], `selfie-${Date.now()}.jpg`, { type: mime });

    onCapture(file, capturedDataUrl);
    onClose();
  };

  const handleFallbackFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const previewUrl = URL.createObjectURL(file);
    onCapture(file, previewUrl);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg p-0 overflow-hidden border-border/80 shadow-2xl rounded-2xl">
        {/* Modal Header */}
        <div className="p-6 pb-4 border-b border-border/50">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Camera className="h-5 w-5" />
              </div>
              <div className="text-left">
                <DialogTitle className="text-lg font-semibold tracking-tight">
                  Take a Verification Selfie
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Keep your face centered and well lit for quick identity approval.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>
        </div>

        {/* Modal Body */}
        <div className="p-6 pt-4 space-y-4">
          {cameraError ? (
            /* Friendly Error & Fallback UI */
            <div className="bg-muted/40 rounded-2xl p-6 border border-border/60 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 mx-auto flex items-center justify-center shadow-sm">
                <CameraOff className="h-7 w-7" />
              </div>

              <div className="space-y-1.5 max-w-sm mx-auto">
                <h4 className="font-semibold text-base text-foreground">
                  {cameraError.title}
                </h4>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {cameraError.message}
                </p>
                {cameraError.detail && (
                  <p className="text-[11px] font-mono text-muted-foreground/75 bg-muted/60 rounded px-2 py-0.5 inline-block">
                    {cameraError.detail}
                  </p>
                )}
              </div>

              {cameraError.isPermission && !cameraError.isIpAddress && (
                <div className="flex items-center gap-2 text-[11px] text-muted-foreground bg-background/80 rounded-lg p-3 border border-border/50 max-w-xs mx-auto text-left">
                  <Info className="h-4 w-4 text-primary shrink-0" />
                  <span>
                    Look for the camera icon in your URL address bar to change permission.
                  </span>
                </div>
              )}

              <div className="pt-2 flex flex-col gap-2.5 justify-center max-w-sm mx-auto">
                {cameraError.isIpAddress && (
                  <Button
                    type="button"
                    variant="default"
                    onClick={() => {
                      window.location.href = window.location.href.replace("127.0.0.1", "localhost");
                    }}
                    className="gap-2 text-xs font-semibold h-9 bg-primary text-primary-foreground shadow-sm w-full"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Switch to http://localhost:8002
                  </Button>
                )}

                <div className="flex flex-col sm:flex-row gap-2.5 justify-center w-full">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => startCamera(facingMode)}
                    className="gap-2 text-xs font-medium h-9 flex-1"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Try Again
                  </Button>

                  <Button
                    type="button"
                    variant={cameraError.isIpAddress ? "outline" : "default"}
                    onClick={() => fileInputRef.current?.click()}
                    className="gap-2 text-xs font-medium h-9 flex-1"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Upload from Files
                  </Button>
                </div>
              </div>
                <input
                  type="file"
                  accept="image/*"
                  ref={fileInputRef}
                  className="hidden"
                  onChange={handleFallbackFileSelect}
                />
              </div>
          ) : capturedDataUrl ? (
            /* Review Captured Photo */
            <div className="space-y-4">
              <div className="relative aspect-[4/3] bg-black rounded-2xl overflow-hidden border border-border/60 shadow-inner">
                <img
                  src={capturedDataUrl}
                  alt="Captured selfie preview"
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-3 left-3 bg-emerald-500/90 text-white text-[11px] font-medium px-2.5 py-1 rounded-full flex items-center gap-1.5 backdrop-blur-sm shadow-sm">
                  <Check className="h-3 w-3" />
                  Photo Captured
                </div>
              </div>

              <div className="flex gap-2.5 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleRetake}
                  className="flex-1 gap-2 h-10 font-medium"
                >
                  <RefreshCw className="h-4 w-4" />
                  Retake
                </Button>
                <Button
                  type="button"
                  onClick={handleConfirm}
                  className="flex-1 gap-2 h-10 font-medium bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  <Check className="h-4 w-4" />
                  Use This Photo
                </Button>
              </div>
            </div>
          ) : (
            /* Live Camera Stream View */
            <div className="space-y-4">
              <div className="relative aspect-[4/3] bg-zinc-950 rounded-2xl overflow-hidden border border-border/80 shadow-md">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
                />

                {/* Face Framing Guide */}
                <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
                  <div className="w-44 h-56 sm:w-52 sm:h-64 border-2 border-dashed border-white/80 rounded-[50%] shadow-[0_0_0_9999px_rgba(0,0,0,0.40)] transition-all" />
                  <span className="mt-3 text-[11px] font-medium text-white/90 bg-black/60 px-3 py-1 rounded-full backdrop-blur-sm">
                    Position your face within the frame
                  </span>
                </div>

                {/* Live Indicator Pill */}
                <div className="absolute top-3 left-3 bg-black/60 text-white text-[11px] px-2.5 py-1 rounded-full flex items-center gap-1.5 backdrop-blur-md">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Live Camera
                </div>

                {/* Flip camera toggle button */}
                {hasMultipleCameras && !isInitializing && (
                  <button
                    type="button"
                    onClick={handleToggleCamera}
                    className="absolute top-3 right-3 p-2 rounded-full bg-black/60 hover:bg-black/80 text-white transition-colors backdrop-blur-md"
                    title="Switch camera"
                  >
                    <SwitchCamera className="h-4 w-4" />
                  </button>
                )}

                {/* Loading indicator */}
                {isInitializing && (
                  <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center text-white space-y-2">
                    <Video className="h-6 w-6 animate-spin text-primary" />
                    <span className="text-xs font-medium">Starting camera...</span>
                  </div>
                )}
              </div>

              {/* Shutter Action & Bottom Bar */}
              <div className="flex items-center justify-between pt-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-xs text-muted-foreground hover:text-foreground gap-1.5 px-2"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Upload file instead
                </Button>
                <input
                  type="file"
                  accept="image/*"
                  ref={fileInputRef}
                  className="hidden"
                  onChange={handleFallbackFileSelect}
                />

                <div className="flex items-center gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={onClose}>
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={handleCapture}
                    disabled={isInitializing || !!cameraError}
                    className="gap-2 px-5 h-9 font-medium"
                  >
                    <Camera className="h-4 w-4" />
                    Take Photo
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer for error state */}
        {cameraError && (
          <div className="px-6 py-3.5 bg-muted/20 border-t border-border/50 flex justify-end">
            <Button type="button" variant="ghost" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
