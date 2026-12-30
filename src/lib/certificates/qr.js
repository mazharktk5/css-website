import QRCode from "qrcode";

export const VERIFY_BASE = "https://cssuop.org/verify";

// Draws the verification QR and its code. x and y are the centre, size the width,
// all fractions of the canvas. Certificates issued before codes existed get nothing.
export async function drawQr(canvas, code, { x = 0.085, y = 0.82, size = 0.07 } = {}) {
    if (!code) return;
    const ctx = canvas.getContext("2d");
    const side = Math.round(size * canvas.width);
    const qr = document.createElement("canvas");
    await QRCode.toCanvas(qr, `${VERIFY_BASE}/${code}`, { margin: 2, width: side });
    const left = x * canvas.width - side / 2;
    const top = y * canvas.height - side / 2;
    const font = Math.max(10, Math.round(side * 0.1));

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(left, top, side, side + font * 1.6);
    ctx.drawImage(qr, left, top, side, side);
    ctx.fillStyle = "#0f172a";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.font = `bold ${font}px sans-serif`;
    ctx.fillText(code, x * canvas.width, top + side, side);
    ctx.textBaseline = "alphabetic";
}
