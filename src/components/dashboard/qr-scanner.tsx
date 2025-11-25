
'use client';

import { useState, useRef, useEffect, useCallback, useImperativeHandle, forwardRef } from 'react';
import jsQR from 'jsqr';
import { useTranslations } from 'next-intl';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { CameraOff, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface QrScannerComponentProps {
  onScanSuccess: (result: string) => void;
  onScanError: (error: Error) => void;
}

export interface QrScannerHandle {
    stopCamera: () => void;
}

export const QrScannerComponent = forwardRef<QrScannerHandle, QrScannerComponentProps>(
    ({ onScanSuccess, onScanError }, ref) => {
    const t = useTranslations("StockManagementPage.client");
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const animationFrameId = useRef<number>();
    const streamRef = useRef<MediaStream | null>(null);

    const [hasPermission, setHasPermission] = useState<boolean | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    const stopCamera = useCallback(() => {
        if (animationFrameId.current) {
            cancelAnimationFrame(animationFrameId.current);
        }
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
        }
        if(videoRef.current) {
            videoRef.current.srcObject = null;
        }
    }, []);

    useImperativeHandle(ref, () => ({
        stopCamera,
    }));


    const tick = useCallback(() => {
        if (videoRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
        if (canvasRef.current) {
            const video = videoRef.current;
            const canvas = canvasRef.current;
            const ctx = canvas.getContext('2d');
            
            if(ctx) {
                canvas.height = video.videoHeight;
                canvas.width = video.videoWidth;
                ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                const code = jsQR(imageData.data, imageData.width, imageData.height, {
                    inversionAttempts: 'dontInvert',
                });

                if (code) {
                    onScanSuccess(code.data);
                    return; // Stop scanning once a code is found
                }
            }
        }
        }
        animationFrameId.current = requestAnimationFrame(tick);
    }, [onScanSuccess]);

    useEffect(() => {
        let isCancelled = false;
        const enableCamera = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
            if (isCancelled) {
                 stream.getTracks().forEach(track => track.stop());
                 return;
            }
            streamRef.current = stream;
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }
            setHasPermission(true);
        } catch (err) {
            setHasPermission(false);
            onScanError(err as Error);
        } finally {
            if (!isCancelled) {
              setIsLoading(false);
            }
        }
        };

        enableCamera();
        
        const videoElement = videoRef.current;
        
        const handleCanPlay = () => {
            if (!isCancelled) {
              animationFrameId.current = requestAnimationFrame(tick);
            }
        }

        videoElement?.addEventListener('canplay', handleCanPlay);

        // Standard React cleanup function
        return () => {
            isCancelled = true;
            videoElement?.removeEventListener('canplay', handleCanPlay);
            stopCamera();
        };
    }, [onScanError, tick, stopCamera]);

    return (
        <div className="p-4 rounded-lg overflow-hidden relative aspect-square bg-muted flex items-center justify-center">
        {isLoading && (
                <div className="flex flex-col items-center gap-2 text-muted-foreground">
                    <Loader2 className="h-8 w-8 animate-spin" />
                    <p>{t('starting_camera')}</p>
                </div>
            )}
            
            {hasPermission === false && !isLoading && (
                <Alert variant="destructive">
                <CameraOff className="h-4 w-4" />
                <AlertTitle>{t('toast_camera_denied_title')}</AlertTitle>
                <AlertDescription>
                    {t('toast_camera_denied_desc')}
                </AlertDescription>
                </Alert>
            )}

            <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                muted
                className={cn("w-full h-full object-cover", { 'hidden': isLoading || hasPermission === false })}
            />
            <canvas ref={canvasRef} className="hidden" />
            <div className="absolute inset-0 border-4 border-primary/50 rounded-lg pointer-events-none" />
        </div>
    );
});

QrScannerComponent.displayName = 'QrScannerComponent';
