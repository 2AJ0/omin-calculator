import { useCallback, useState, useRef } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, Loader2, Camera, X } from 'lucide-react';
import Webcam from 'react-webcam';
import { haptic } from '../lib/utils';

interface ImageInputProps {
  onCapture: (base64: string) => void;
  isProcessing: boolean;
}

export default function ImageInput({ onCapture, isProcessing }: ImageInputProps) {
  const [showWebcam, setShowWebcam] = useState(false);
  const webcamRef = useRef<Webcam>(null);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result as string;
        onCapture(base64.split(',')[1]);
      };
      reader.readAsDataURL(file);
    }
  }, [onCapture]);

  const capture = useCallback(() => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (imageSrc) {
      onCapture(imageSrc.split(',')[1]);
      setShowWebcam(false);
    }
  }, [webcamRef, onCapture]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
    onDrop,
    accept: { 'image/*': [] },
    multiple: false
  } as any);

  if (showWebcam) {
    return (
      <div className="space-y-4">
        <div className="relative border-2 border-[#141414] bg-black aspect-video overflow-hidden">
          <Webcam
            audio={false}
            ref={webcamRef}
            screenshotFormat="image/jpeg"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 border-[20px] border-black/20 pointer-events-none">
            <div className="w-full h-full border border-white/30" />
          </div>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => {
              haptic('medium');
              capture();
            }}
            className="flex-1 bg-[#141414] text-[#E4E3E0] py-3 text-[10px] font-mono uppercase tracking-widest hover:bg-[#141414]/90 flex items-center justify-center gap-2"
          >
            <Camera className="w-4 h-4" />
            Capture Photo
          </button>
          <button 
            onClick={() => setShowWebcam(false)}
            className="px-6 border border-[#141414] text-[10px] font-mono uppercase tracking-widest hover:bg-[#141414]/5 transition-colors"
          >
            Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div 
          {...getRootProps()} 
          className={`
            border-2 border-dashed border-[#141414] p-12 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-4
            ${isDragActive ? 'bg-[#141414]/5 scale-[0.99]' : 'hover:bg-[#141414]/5'}
            ${isProcessing ? 'pointer-events-none opacity-50' : ''}
          `}
        >
          <input {...getInputProps()} />
          <Upload className="w-8 h-8 opacity-40" />
          <div>
            <p className="font-serif italic text-lg leading-tight">Upload Image</p>
            <p className="text-[10px] font-mono uppercase tracking-widest opacity-40 mt-1">Drag or Click</p>
          </div>
        </div>

        <button 
          onClick={() => {
            haptic('medium');
            setShowWebcam(true);
          }}
          disabled={isProcessing}
          className="border-2 border-[#141414] p-12 text-center hover:bg-[#141414] hover:text-[#E4E3E0] transition-colors flex flex-col items-center justify-center gap-4 group disabled:opacity-50"
        >
          <Camera className="w-8 h-8 opacity-40 group-hover:opacity-100 transition-opacity" />
          <div>
            <p className="font-serif italic text-lg leading-tight">Use Camera</p>
            <p className="text-[10px] font-mono uppercase tracking-widest opacity-40 group-hover:opacity-60 mt-1 transition-opacity">Take Photo</p>
          </div>
        </button>
      </div>

      <div className="flex items-center gap-4 opacity-40">
        <div className="flex-1 h-[1px] bg-[#141414]" />
        <span className="text-[8px] font-mono uppercase tracking-tighter">AI-Enabled Scanning</span>
        <div className="flex-1 h-[1px] bg-[#141414]" />
      </div>
    </div>
  );
}
