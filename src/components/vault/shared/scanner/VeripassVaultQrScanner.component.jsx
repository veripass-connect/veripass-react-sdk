import React, { useEffect, useRef, useState } from 'react';
import { Box } from '@mui/material';
import QrCodeScannerOutlinedIcon from '@mui/icons-material/QrCodeScannerOutlined';

import { AccessNotice } from '@components/auth/access/shared/elements/VeripassAccessElements.component';
import { PeopleButton, PeopleDialog } from '@components/user/user-management/shared/elements/VeripassPeopleElements.component';

const SCAN_EVERY_MILLISECONDS = 300;

/** Whether this browser reads QR codes from the camera with its own `BarcodeDetector`. */
export const canScanQr = (scope = globalThis) => Boolean(scope?.BarcodeDetector && scope?.navigator?.mediaDevices?.getUserMedia);

/**
 * Reads a QR code with the camera and the `BarcodeDetector` of the browser: the image never leaves
 * the device. Answers the text of the first code through `onRead`.
 */
export const VeripassVaultQrScanner = ({ isOpen, title, lead, failedText, copy, colors, onRead, onClose }) => {
  const video = useRef(null);
  const [isFailed, setIsFailed] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    let stream = null;
    let timer = null;
    let isAlive = true;

    const start = async () => {
      try {
        const detector = new globalThis.BarcodeDetector({ formats: ['qr_code'] });

        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });

        if (!isAlive || !video.current) {
          return;
        }

        video.current.srcObject = stream;
        await video.current.play();
        timer = setInterval(async () => {
          const codes = await detector.detect(video.current).catch(() => []);
          const text = codes[0]?.rawValue;

          if (text && isAlive) {
            isAlive = false;
            onRead(text);
          }
        }, SCAN_EVERY_MILLISECONDS);
      } catch (error) {
        setIsFailed(true);
      }
    };

    setIsFailed(false);
    start();

    return () => {
      isAlive = false;
      clearInterval(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [isOpen, onRead]);

  return (
    <PeopleDialog
      isOpen={isOpen}
      title={title}
      lead={lead}
      icon={QrCodeScannerOutlinedIcon}
      width={420}
      colors={colors}
      copy={copy}
      onClose={onClose}
      actions={
        <PeopleButton colors={colors} onClick={onClose}>
          {copy.common.cancel}
        </PeopleButton>
      }
    >
      {isFailed ? (
        <AccessNotice tone="error">{failedText}</AccessNotice>
      ) : (
        <Box
          component="video"
          ref={video}
          muted
          playsInline
          aria-label={title}
          sx={{ width: '100%', aspectRatio: '1 / 1', objectFit: 'cover', borderRadius: '10px', backgroundColor: '#0f172a' }}
        />
      )}
    </PeopleDialog>
  );
};
