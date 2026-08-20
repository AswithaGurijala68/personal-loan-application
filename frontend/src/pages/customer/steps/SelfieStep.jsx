import { useRef, useState, useEffect, useCallback } from 'react';
import api, { apiErrorMessage } from '../../../lib/api';
import { Button, Alert, Card } from '../../../components/ui';

export default function SelfieStep({ onAdvance }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const [streaming, setStreaming] = useState(false);
  const [startingCamera, setStartingCamera] = useState(false);
  const [capturedBlob, setCapturedBlob] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [captureType, setCaptureType] = useState(null); // 'camera' | 'upload'
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [cameraError, setCameraError] = useState('');

  // Stop any active camera stream tracks
  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      try {
        streamRef.current.getTracks().forEach((track) => {
          track.stop();
        });
      } catch (e) {
        console.warn('Error stopping stream tracks:', e);
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setStreaming(false);
    setStartingCamera(false);
  }, []);

  // Cleanup stream on component unmount
  useEffect(() => {
    return () => {
      stopCameraStream();
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [stopCameraStream, previewUrl]);

  async function startCamera() {
    setCameraError('');
    setError('');
    setStartingCamera(true);

    // 1. Check for browser mediaDevices support & Secure Context
    if (typeof navigator === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setStartingCamera(false);
      const isLocalhost =
        typeof window !== 'undefined' &&
        (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
      if (typeof window !== 'undefined' && !window.isSecureContext && !isLocalhost) {
        setCameraError(
          'Camera access is blocked because this page is not served over a secure connection (HTTPS or localhost). Please use the "Upload Photo" option below.'
        );
      } else {
        setCameraError(
          'Your browser does not support camera capture (getUserMedia API). Please use the "Upload Photo" option below.'
        );
      }
      return;
    }

    // Stop any existing stream before starting a new one
    stopCameraStream();

    let stream = null;

    // 2. Try preferred constraints (front-facing user camera with ideal resolution)
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
    } catch (firstErr) {
      console.warn('First getUserMedia attempt failed, trying fallback constraints:', firstErr);
      // 3. Fallback attempt with generic video constraint
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      } catch (fallbackErr) {
        setStartingCamera(false);
        const errName = fallbackErr.name || firstErr.name || '';
        const errMsg = fallbackErr.message || firstErr.message || '';
        console.error('Camera access failed:', fallbackErr);

        if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
          setCameraError(
            'Camera permission was denied. Please click the lock/camera icon in your browser URL bar, grant camera permission, and click "Open Camera" again.'
          );
        } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
          setCameraError(
            'No camera hardware was detected on your computer/device. Please check that your webcam is plugged in or use the "Upload Photo" option below.'
          );
        } else if (errName === 'NotReadableError' || errName === 'TrackStartError') {
          setCameraError(
            'Camera is in use by another application (e.g., Zoom, Microsoft Teams, or another browser window). Please close other apps and try again, or use "Upload Photo".'
          );
        } else if (errName === 'OverconstrainedError') {
          setCameraError(
            'The camera does not satisfy the required video settings. Please use the "Upload Photo" option below.'
          );
        } else {
          setCameraError(
            `Unable to open camera (${errMsg || 'unknown error'}). You can upload a portrait photo from your device instead.`
          );
        }
        return;
      }
    }

    if (!stream) {
      setStartingCamera(false);
      setCameraError('No video stream received from camera. Please use the photo upload option.');
      return;
    }

    streamRef.current = stream;

    // Attach stream to video element
    if (videoRef.current) {
      videoRef.current.srcObject = stream;
      try {
        await videoRef.current.play();
      } catch (playErr) {
        console.warn('Video play() issue:', playErr);
      }
    }

    setStreaming(true);
    setStartingCamera(false);
  }

  function capture() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    const width = video.videoWidth || 640;
    const height = video.videoHeight || 480;

    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    // Mirror for natural selfie capture
    ctx.save();
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, width, height);
    ctx.restore();

    canvas.toBlob((blob) => {
      if (blob) {
        setCapturedBlob(blob);
        setPreviewUrl(URL.createObjectURL(blob));
        setCaptureType('camera');
        stopCameraStream();
      }
    }, 'image/jpeg', 0.92);
  }

  function handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid image file (JPG, PNG, or WebP).');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError('Image size exceeds 8MB limit. Please upload a smaller file.');
      return;
    }

    stopCameraStream();
    if (previewUrl) URL.revokeObjectURL(previewUrl);

    setCapturedBlob(file);
    setPreviewUrl(URL.createObjectURL(file));
    setCaptureType('upload');
    setError('');
    setCameraError('');
  }

  function retake() {
    stopCameraStream();
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setCapturedBlob(null);
    setPreviewUrl(null);
    setCaptureType(null);
    setError('');
    setCameraError('');
  }

  async function submit() {
    if (!capturedBlob) {
      setError('Please take a live selfie or upload a photo to proceed.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('selfie', capturedBlob, 'selfie.jpg');
      await api.post('/application/selfie', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await onAdvance();
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="p-6 sm:p-8 max-w-2xl">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[11px] uppercase tracking-[0.18em] font-bold text-amber-600">Step 8 of 8</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-100 font-semibold">
                Identity Check
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-950">Live Selfie Verification</h2>
            <p className="text-slate-600 text-sm mt-1 max-w-2xl">
              This is the final verification before loan decisioning. Take a clear live selfie using your camera or upload a clear frontal portrait photo.
            </p>
          </div>
          <div className="hidden sm:flex w-11 h-11 rounded-xl bg-slate-100 items-center justify-center text-lg shadow-sm">
            📸
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-5 h-1.5 rounded-full bg-slate-100 overflow-hidden">
          <div className="h-full w-[100%] bg-amber-400 rounded-full transition-all duration-500" />
        </div>
      </div>

      {error && <Alert>{error}</Alert>}
      {cameraError && <Alert type="info">{cameraError}</Alert>}

      {/* Camera / Preview Viewport */}
      <div className="rounded-2xl overflow-hidden bg-slate-900 border border-slate-200 aspect-[4/3] flex items-center justify-center mb-5 relative shadow-inner">
        {/* Live Video Element */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`w-full h-full object-cover -scale-x-100 ${streaming ? 'block' : 'hidden'}`}
          onLoadedMetadata={() => {
            if (videoRef.current) {
              videoRef.current.play().catch((e) => console.warn('Video auto-play suppressed:', e));
            }
          }}
        />

        {/* Captured Preview Image */}
        {previewUrl && (
          <div className="w-full h-full relative">
            <img src={previewUrl} alt="Captured portrait" className="w-full h-full object-cover" />
            <div className="absolute top-3 left-3 bg-slate-900/80 backdrop-blur-md text-white text-[11px] font-semibold px-3 py-1 rounded-full border border-white/20">
              {captureType === 'camera' ? '📷 Live Selfie' : '📁 Uploaded Photo'}
            </div>
          </div>
        )}

        {/* Starting / Loading Camera state */}
        {startingCamera && !previewUrl && (
          <div className="text-center p-6 text-white space-y-3">
            <div className="w-10 h-10 border-4 border-amber-400 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="font-medium text-sm text-white/90">Starting camera hardware…</p>
            <p className="text-xs text-white/50">Please allow camera permissions if prompted</p>
          </div>
        )}

        {/* Default Idle Placeholder */}
        {!streaming && !startingCamera && !previewUrl && (
          <div className="text-center p-6 text-white/50 space-y-2">
            <div className="w-16 h-16 rounded-full bg-white/10 mx-auto flex items-center justify-center text-2xl mb-3">
              📷
            </div>
            <p className="font-semibold text-white/80 text-sm">No photo captured yet</p>
            <p className="text-xs text-white/40 max-w-xs">
              Click 'Open Camera' to take a real-time live selfie, or choose 'Upload Photo' from your device.
            </p>
          </div>
        )}
        <canvas ref={canvasRef} className="hidden" />
      </div>

      {/* Guidelines Box */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 mb-6 flex items-start gap-2.5">
        <span className="text-amber-500 font-bold">💡</span>
        <div>
          <p className="font-medium text-slate-800">Photo Requirements:</p>
          <p className="mt-0.5 text-slate-600">
            Ensure good lighting, look straight at the camera, and remove sunglasses, hats, or face masks. Both camera selfies and file uploads are accepted for loan verification.
          </p>
        </div>
      </div>

      {/* Action Controls */}
      {!previewUrl ? (
        <div className="flex flex-wrap gap-3">
          {!streaming ? (
            <Button
              variant="gold"
              onClick={startCamera}
              disabled={startingCamera}
              className="flex-1 min-w-[140px]"
            >
              {startingCamera ? 'Connecting…' : '📷 Open Camera'}
            </Button>
          ) : (
            <>
              <Button variant="gold" onClick={capture} className="flex-1 min-w-[140px]">
                ⚡ Capture Selfie
              </Button>
              <Button variant="outline" onClick={stopCameraStream} className="min-w-[100px]">
                ✕ Close Camera
              </Button>
            </>
          )}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileUpload}
            className="hidden"
            id="selfie-file-upload"
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => document.getElementById('selfie-file-upload').click()}
            className="flex-1 min-w-[140px]"
          >
            📁 Upload Photo Instead
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={retake} disabled={loading} className="flex-1">
            🔄 Retake / Change Photo
          </Button>
          <Button variant="gold" onClick={submit} disabled={loading} className="flex-1 font-bold">
            {loading ? 'Submitting Application…' : 'Submit Application for Review →'}
          </Button>
        </div>
      )}
    </Card>
  );
}
