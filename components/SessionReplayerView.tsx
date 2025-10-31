import React, { useRef, useState } from 'react';
import { Replayer } from 'rrweb';
import { UploadIcon } from './Icons';
import { Spinner } from './Spinner';

export const SessionReplayerView: React.FC = () => {
  const replayerRef = useRef<HTMLDivElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [fileName, setFileName] = useState('');
  const [rrReplayer, setRrReplayer] = useState<Replayer | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsLoading(true);
    setFileName(file.name);
    // Clear previous replay if any
    if (rrReplayer) {
      rrReplayer.pause();
    }
    if (replayerRef.current) {
      replayerRef.current.innerHTML = '';
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        if (!event.target?.result) throw new Error("Could not read file.");
        const events = JSON.parse(event.target.result as string);

        if (replayerRef.current) {
          const replayerInstance = new Replayer(events, {
            root: replayerRef.current,
            liveMode: false,
          });

          setRrReplayer(replayerInstance);

          replayerInstance.play();
        }
      } catch (error) {
        console.error("Failed to parse or replay session:", error);
        alert("Failed to load session file. Is it a valid JSON recording from this app?");
      } finally {
        setIsLoading(false);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="p-6 h-full flex flex-col">
      <div className="flex-shrink-0">
        <h3 className="text-xl font-bold">Session Replayer</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Upload a JSON recording file to replay a user session and debug errors.
        </p>
        <div className="mt-4 flex items-center gap-4">
          <label htmlFor="session-file" className="px-4 py-2 bg-primary-600 text-white font-semibold rounded-lg shadow-md hover:bg-primary-700 cursor-pointer inline-flex items-center gap-2">
            <UploadIcon className="w-5 h-5"/>
            Upload Recording
          </label>
          <input id="session-file" type="file" accept="application/json" className="hidden" onChange={handleFileSelect} />
          {fileName && <span className="text-sm text-gray-600 dark:text-gray-300 truncate">{fileName}</span>}
        </div>
      </div>

      <div className="mt-6 flex-grow border-2 border-gray-300 dark:border-gray-600 rounded-lg bg-gray-100 dark:bg-gray-900 relative overflow-hidden">
        {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/20 z-20">
                <Spinner />
            </div>
        )}
        <div ref={replayerRef} className="w-full h-full bg-white flex items-center justify-center">
            {!fileName && <p className="text-gray-400">Upload a session file to begin replay.</p>}
        </div>
      </div>
    </div>
  );
};