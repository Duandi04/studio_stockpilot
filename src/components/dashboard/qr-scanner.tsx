
'use client';

import { QrScanner } from '@yudiel/react-qr-scanner';
import { useTranslations } from 'next-intl';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { CameraOff } from 'lucide-react';
import { useState } from 'react';

interface QrScannerComponentProps {
  onScanSuccess: (result: string) => void;
  onScanError: (error: Error) => void;
}

export function QrScannerComponent({ onScanSuccess, onScanError }: QrScannerComponentProps) {
  const t = useTranslations("StockManagementPage.client");
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);

  const handleDecode = (result: string) => {
    onScanSuccess(result);
  };
  
  const handleError = (error: Error) => {
    // Check for camera permission errors
    if (error?.name === 'NotAllowedError' || error?.name === 'NotFoundError') {
        setHasCameraPermission(false);
    }
    onScanError(error);
  };

  return (
    <div className="p-4 rounded-lg overflow-hidden relative aspect-square bg-muted flex items-center justify-center">
        {hasCameraPermission === false ? (
             <Alert variant="destructive">
              <CameraOff className="h-4 w-4" />
              <AlertTitle>{t('toast_camera_denied_title')}</AlertTitle>
              <AlertDescription>
                {t('toast_camera_denied_desc')}
              </AlertDescription>
            </Alert>
        ) : (
            <QrScanner
                onDecode={handleDecode}
                onError={handleError}
                scanDelay={500}
                constraints={{
                    video: {
                        facingMode: 'environment'
                    }
                }}
                containerStyle={{ width: '100%', height: '100%', paddingTop: 0 }}
                videoStyle={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
        )}
      <div className="absolute inset-0 border-4 border-primary/50 rounded-lg pointer-events-none" />
    </div>
  );
}
