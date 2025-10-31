import React, { useRef, useEffect, useState } from 'react';
import { NoCameraIcon, XIcon } from './Icons';
import { Spinner } from './Spinner';

interface BarcodeScannerModalProps {
  isOpen: boolean;
  onScan: (barcode: string) => void;
  onClose: () => void;
}

declare global {
  interface Window { BarcodeDetector: any; }
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({ isOpen, onScan, onClose }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    setError(null);
    setIsInitializing(true);

    if (!('BarcodeDetector' in window)) {
      setError('Barcode scanning is not supported by your browser.');
      setIsInitializing(false);
      return;
    }

    let stream: MediaStream | null = null;
    let animationFrameId: number;
    let isScanning = true;
    const videoElement = videoRef.current;
    const detector = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'qr_code', 'code_128', 'code_39', 'codabar', 'itf'] });

    const detectBarcode = async () => {
      if (videoElement && videoElement.readyState >= 3 && isScanning) {
        try {
          const barcodes = await detector.detect(videoElement);
          if (barcodes.length > 0) {
            isScanning = false;
            cancelAnimationFrame(animationFrameId);
            onScan(barcodes[0].rawValue);
          }
        } catch (err) {
          // Ignore single frame errors
        }
      }
      if (isScanning) {
        animationFrameId = requestAnimationFrame(detectBarcode);
      }
    };
    
    const startDetectionLoop = () => {
        cancelAnimationFrame(animationFrameId);
        detectBarcode();
    };

    const enableCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (videoElement) {
          videoElement.srcObject = stream;
          videoElement.onloadedmetadata = () => setIsInitializing(false);
          videoElement.addEventListener('play', startDetectionLoop);
          videoElement.play().catch(e => {
            console.error("Video play promise rejected:", e);
            setError("Could not start video playback.");
            setIsInitializing(false);
          });
        }
      } catch (err) {
        console.error('Error accessing camera:', err);
        setError('Camera access was denied or is unavailable.');
        setIsInitializing(false);
      }
    };

    enableCamera();

    return () => {
      isScanning = false;
      cancelAnimationFrame(animationFrameId);
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
      if (videoElement) {
        videoElement.removeEventListener('play', startDetectionLoop);
        videoElement.srcObject = null;
      }
    };
  }, [isOpen, onScan]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-black rounded-2xl shadow-2xl w-full max-w-xl h-auto aspect-[4/3] relative overflow-hidden" onClick={e => e.stopPropagation()}>
        {error ? (
          <div className="w-full h-full flex flex-col items-center justify-center text-center p-4 bg-gray-800">
            <NoCameraIcon className="mx-auto h-16 w-16 text-red-400 mb-4" />
            <h2 className="text-xl font-bold text-red-400">Scanner Error</h2>
            <p className="text-gray-300 mt-2">{error}</p>
            <button onClick={onClose} className="mt-6 px-6 py-2 bg-primary-600 text-white font-semibold rounded-lg shadow-md">Close</button>
          </div>
        ) : (
          <>
            <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
            {isInitializing && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                <Spinner />
                <p className="ml-4 text-white">Initializing camera...</p>
              </div>
            )}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-11/12 max-w-md h-24 sm:h-32 border-4 border-white/50 rounded-2xl shadow-lg"/>
            </div>
            <p className="absolute top-4 left-1/2 -translate-x-1/2 text-white font-semibold bg-black/50 px-3 py-1.5 rounded-lg text-sm">Align barcode inside the rectangle</p>
            <button onClick={onClose} className="absolute top-4 right-4 p-2 bg-black/50 rounded-full text-white hover:bg-black/80">
              <XIcon className="w-6 h-6" />
            </button>
          </>
        )}
      </div>
    </div>
  );
};
