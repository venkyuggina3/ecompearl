import { QRCodeSVG } from 'qrcode.react';

export default function QRCodeCard({ url }) {
    const appUrl = url || window.location.origin;

    return (
        <div className="qr-card">
            <h3>Scan to Shop</h3>
            <div className="qr-code-wrap">
                <QRCodeSVG
                    value={appUrl}
                    size={180}
                    bgColor="#ffffff"
                    fgColor="#1A1A2E"
                    level="M"
                    includeMargin
                />
            </div>
            <p className="qr-url">{appUrl}</p>
            <p className="qr-hint">Point your phone camera at the QR code to open Venky'sPearls</p>
        </div>
    );
}
