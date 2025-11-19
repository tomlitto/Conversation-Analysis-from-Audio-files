import React, { useState, useRef, useCallback } from 'react';
import { Upload, Mic, Square, FileAudio, AlertCircle } from 'lucide-react';
import { AppState } from '../types';

interface FileUploadProps {
  onFileSelect: (base64: string, mimeType: string) => void;
  appState: AppState;
}

export const FileUpload: React.FC<FileUploadProps> = ({ onFileSelect, appState }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const processFile = (file: File) => {
    setError(null);
    if (!file.type.startsWith('audio/')) {
      setError("Please upload a valid audio file (MP3, WAV, AAC, etc).");
      return;
    }

    // Size check (limit to ~7MB to prevent XHR/RPC errors in browser environments)
    // Base64 encoding increases size by ~33%. 7MB * 1.33 ≈ 9.3MB, safely under typical 10MB proxy limits.
    const MAX_SIZE = 7 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      setError("File is too large. Please use a file smaller than 7MB to avoid upload errors.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // Remove Data URL prefix to get raw base64
      const base64 = result.split(',')[1];
      onFileSelect(base64, file.type);
    };
    reader.onerror = () => setError("Failed to read file");
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      chunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorderRef.current.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        processFile(new File([blob], "recording.webm", { type: 'audio/webm' }));
        stream.getTracks().forEach(track => track.stop()); // Clean up
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
      setError(null);
    } catch (err) {
      console.error(err);
      setError("Could not access microphone. Please allow permissions.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  return (
    <div className="w-full max-w-3xl mx-auto">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`
          relative border-2 border-dashed rounded-2xl p-12 text-center transition-all duration-200
          ${isDragging 
            ? 'border-brand-500 bg-brand-50 scale-[1.02]' 
            : 'border-slate-300 bg-white hover:border-brand-400 hover:bg-slate-50'
          }
        `}
      >
        <div className="flex flex-col items-center gap-4">
          <div className={`p-4 rounded-full ${isRecording ? 'bg-red-100 animate-pulse' : 'bg-brand-100'}`}>
            {isRecording ? (
               <div className="h-8 w-8 rounded bg-red-500 flex items-center justify-center text-white cursor-pointer" onClick={stopRecording}>
                 <Square size={20} fill="currentColor" />
               </div>
            ) : (
               <FileAudio className="h-8 w-8 text-brand-600" />
            )}
          </div>
          
          <div className="space-y-2">
            <h3 className="text-xl font-semibold text-slate-900">
              {isRecording ? "Recording in progress..." : "Upload Meeting Audio"}
            </h3>
            <p className="text-slate-500 text-sm max-w-md mx-auto">
              {isRecording 
                ? "Click the stop button when you are finished." 
                : "Drag & drop an audio file (mp3, wav, m4a) here, or click to browse."}
            </p>
          </div>

          {!isRecording && (
            <div className="flex gap-4 mt-4">
              <label className="cursor-pointer inline-flex items-center gap-2 px-6 py-3 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-medium transition-colors shadow-sm hover:shadow">
                <Upload size={18} />
                <span>Choose File</span>
                <input type="file" accept="audio/*" className="hidden" onChange={handleFileInput} />
              </label>
              
              <div className="relative flex items-center">
                <span className="text-slate-400 text-sm font-medium px-2">OR</span>
              </div>

              <button 
                onClick={startRecording}
                className="inline-flex items-center gap-2 px-6 py-3 bg-white border border-slate-200 hover:bg-slate-50 hover:border-slate-300 text-slate-700 rounded-xl font-medium transition-all shadow-sm"
              >
                <Mic size={18} className="text-brand-600" />
                <span>Record Mic</span>
              </button>
            </div>
          )}
        </div>

        {error && (
          <div className="absolute bottom-4 left-0 right-0 mx-auto w-max max-w-[90%] flex items-center gap-2 text-red-600 bg-red-50 px-4 py-2 rounded-lg text-sm">
            <AlertCircle size={16} />
            {error}
          </div>
        )}
      </div>
    </div>
  );
};