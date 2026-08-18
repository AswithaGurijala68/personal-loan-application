import { useRef, useState } from 'react';
import api, { apiErrorMessage } from '../../../lib/api';
import { Button, Alert, Card } from '../../../components/ui';

export default function SelfieStep({ onAdvance }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [streaming, setStreaming] = useState(false);
  const [capturedBlob, setCapturedBlob] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [cameraError, setCameraError] = useState('');

  async function startCamera() {
    setCameraError('');
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setStreaming(true);
    } catch (err) {
      setCameraError('Could not access camera (permissions denied or not available). Please use the photo upload option below.');
    }
  }

  function capture() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1); // mirror for natural selfie
    ctx.drawImage(video, 0, 0);

    canvas.toBlob((blob) => {
      if (blob) {
        setCapturedBlob(blob);
        setPreviewUrl(URL.createObjectURL(blob));
        const stream = video.srcObject;
        stream?.getTracks().forEach((t) => t.stop());
        setStreaming(false);
      }
    }, 'image/jpeg', 0.92);
  }

  function handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid image file (JPG, PNG).');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError('Image size exceeds 8MB limit. Please upload a smaller file.');
      return;
    }

    setCapturedBlob(file);
    setPreviewUrl(URL.createObjectURL(file));
    setError('');
  }

  function retake() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setCapturedBlob(null);
    setPreviewUrl(null);
    setError('');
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
        <video
          ref={videoRef}
          className={`w-full h-full object-cover -scale-x-100 ${streaming ? '' : 'hidden'}`}
          muted
          playsInline
        />
        {previewUrl && (
          <img src={previewUrl} alt="Captured portrait" className="w-full h-full object-cover" />
        )}
        {!streaming && !previewUrl && (
          <div className="text-center p-6 text-white/50 space-y-2">
            <div className="w-16 h-16 rounded-full bg-white/10 mx-auto flex items-center justify-center text-2xl mb-3">
              📷
            </div>
            <p className="font-semibold text-white/80 text-sm">No photo captured yet</p>
            <p className="text-xs text-white/40 max-w-xs">
              Click 'Use Camera' to take a real-time live selfie, or choose 'Upload Photo' from your device.
            </p>
          </div>
        )}
        <canvas ref={canvasRef} className="hidden" />
      </div>

      {/* Guidelines Box */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 mb-6 flex items-start gap-2.5">
        <span className="text-amber-500 font-bold">💡</span>
        <p>
          Ensure good lighting, look straight into the camera, and remove any sunglasses, hats, or face masks.
        </p>
      </div>

      {/* Action Controls */}
      {!previewUrl ? (
        <div className="flex flex-wrap gap-3">
          {!streaming ? (
            <Button variant="gold" onClick={startCamera} className="flex-1 min-w-[140px]">
              📷 Open Camera
            </Button>
          ) : (
            <Button variant="gold" onClick={capture} className="flex-1 min-w-[140px]">
              ⚡ Capture Selfie
            </Button>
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
            🔄 Retake Photo
          </Button>
          <Button variant="gold" onClick={submit} disabled={loading} className="flex-1 font-bold">
            {loading ? 'Submitting Application…' : 'Submit Application for Review →'}
          </Button>
        </div>
      )}
    </Card>
  );
}
