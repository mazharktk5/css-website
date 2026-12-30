"use client";

import { useEffect, useRef } from "react";
import { drawQr } from "@/lib/certificates/qr";

export default function CertificateCanvas({
    fullName,
    description,
    leftSignatureName,
    rightSignatureName,
    rightSignatureRole,
    leadSignatureUrl, // New: Dynamic signature image
    presidentSignatureUrl, // Per-record president (left) signature — stamped on new certs
    code,
    isPreview = false, // New: Whether to show the canvas or keep it hidden
    onReady
}) {
    const canvasRef = useRef(null);
    const hasCalledReady = useRef(false);

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d");
        const image = new Image();

        image.src = "/images/certificates/Certificates Css.png";
        image.onload = async () => {
            hasCalledReady.current = false; // Reset lock on new image load
            // Helper to load images and wait for them
            const loadImg = (src) => new Promise((resolve) => {
                const img = new Image();
                img.crossOrigin = "anonymous";
                img.onload = () => resolve(img);
                img.onerror = () => resolve(null);
                img.src = src;
            });

            // Helper to remove white/gray/shadowy background from a signature photo
            const removeBg = (img) => {
                if (!img) return null;
                const tempCanvas = document.createElement("canvas");
                const tCtx = tempCanvas.getContext("2d");
                tempCanvas.width = img.width;
                tempCanvas.height = img.height;
                tCtx.drawImage(img, 0, 0);

                const imgData = tCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
                const data = imgData.data;

                // 1. Levels Adjustment & Thresholding
                for (let i = 0; i < data.length; i += 4) {
                    let r = data[i], g = data[i + 1], b = data[i + 2];

                    // Boost contrast: Map gray range [120-255] to pure white
                    // This forces shadowy backgrounds to become transparent
                    const luminance = (r + g + b) / 3;

                    if (luminance > 135) {
                        data[i + 3] = 0; // Pure Transparent
                    } else {
                        // Enhance the remaining "ink" to be solid black/dark blue
                        // This makes the signature look sharp even if the photo was blurry
                        const strength = 1.8; // Ink boost factor
                        data[i] = Math.max(0, Math.min(255, r * strength - 100));
                        data[i + 1] = Math.max(0, Math.min(255, g * strength - 100));
                        data[i + 2] = Math.max(0, Math.min(255, b * strength - 100));
                    }
                }
                tCtx.putImageData(imgData, 0, 0);
                return tempCanvas;
            };

            // Fuzzy Search for signature files based on keywords in the role
            const roleLower = (rightSignatureRole || "").toLowerCase();
            let matchedFile = null;

            if (roleLower.includes("se club") || (roleLower.includes("se") && roleLower.includes("lead"))) {
                matchedFile = "se_club_lead.jpeg";
            } else if (roleLower.includes("ai club") || (roleLower.includes("ai") && roleLower.includes("lead"))) {
                matchedFile = "ai_club_lead.jpeg";
            } else if (roleLower.includes("trainer") || roleLower.includes("speaker")) {
                matchedFile = "trainer_signature.jpeg";
            } else if (
                roleLower.includes("chief") ||
                roleLower.includes("organizer") ||
                roleLower.includes("patron") ||
                roleLower.includes("general") ||
                roleLower === "css"
            ) {
                // General CSS event — use Patron (Chief Organizer) signature
                matchedFile = "cheif-organizer.jpeg";
            }
            // matchedFile stays null if no keyword matches (will fall through to dynamic upload or cursive text)

            // Load signatures in parallel
            // 1. President (record override for new certs > legacy default file)
            // 2. Dynamic Upload (record-specific override — wins when present)
            // 3. Smart Match (e.g., se_club_lead.jpeg — legacy fallback)
            const [rawPresImg, rawSmartMatchImg, rawDynamicImg] = await Promise.all([
                loadImg(presidentSignatureUrl || "/images/signature/president_signature.jpeg"),
                matchedFile ? loadImg(`/images/signature/${matchedFile}`) : Promise.resolve(null),
                leadSignatureUrl ? loadImg(leadSignatureUrl) : Promise.resolve(null)
            ]);

            // Final Lead Signature Selection: Dynamic Upload > Smart Match
            // Records with an uploaded signature (new certs) show that image;
            // legacy records without one keep the keyword-matched file (old lead).
            const rawLeadImg = rawDynamicImg || rawSmartMatchImg;

            // Remove background from signatures
            const presImg = removeBg(rawPresImg);
            const leadImg = removeBg(rawLeadImg);

            // Set canvas size to match background template
            canvas.width = image.width;
            canvas.height = image.height;

            // Draw background template
            ctx.drawImage(image, 0, 0);

            // ... [Text Wrapping Helper logic remains same] ...
            const drawWrappedText = (text, x, y, maxWidth, lineHeight) => {
                const words = text.split(" ");
                let currentY = y;
                let currentLine = [];

                const flush = (line, startInside) => {
                    let totalWidth = 0;
                    let currentInside = startInside;

                    // 1. First pass: Measure total width while tracking bold state
                    line.forEach(word => {
                        const hasQuote = (word.match(/"/g) || []).length;
                        const isBold = currentInside || word.includes('"');
                        ctx.font = isBold ? "bold 38px 'Poppins', sans-serif" : "500 38px 'Poppins', sans-serif";
                        totalWidth += ctx.measureText(word + " ").width;
                        if (hasQuote % 2 !== 0) currentInside = !currentInside;
                    });

                    // 2. Second pass: Draw words
                    let startX = x - (totalWidth - ctx.measureText(" ").width) / 2;
                    currentInside = startInside;

                    line.forEach((word) => {
                        const hasQuote = (word.match(/"/g) || []).length;
                        const isBold = currentInside || word.includes('"');
                        ctx.font = isBold ? "bold 38px 'Poppins', sans-serif" : "500 38px 'Poppins', sans-serif";
                        ctx.textAlign = "left";
                        ctx.fillText(word, startX, currentY);
                        startX += ctx.measureText(word + " ").width;
                        if (hasQuote % 2 !== 0) currentInside = !currentInside;
                    });
                    currentY += lineHeight;
                };

                let lineInside = false;
                words.forEach((word) => {
                    const hasQuote = (word.match(/"/g) || []).length;
                    const isBold = lineInside || word.includes('"');

                    ctx.font = isBold ? "bold 38px 'Poppins', sans-serif" : "500 38px 'Poppins', sans-serif";
                    const wordWidth = ctx.measureText(word + " ").width;

                    const currentLineWidth = currentLine.reduce((acc, w) => {
                        return acc + ctx.measureText(w + " ").width;
                    }, 0);

                    if (currentLineWidth + wordWidth > maxWidth && currentLine.length > 0) {
                        flush(currentLine, lineInside);
                        // Update lineInside state for the next line based on the words we just flushed
                        currentLine.forEach(w => {
                            const qCount = (w.match(/"/g) || []).length;
                            if (qCount % 2 !== 0) lineInside = !lineInside;
                        });
                        currentLine = [word];
                    } else {
                        currentLine.push(word);
                    }
                });
                if (currentLine.length > 0) flush(currentLine, lineInside);
            };

            // Configure Text Styles
            ctx.textAlign = "center";
            ctx.fillStyle = "#1e293b";

            // 1. Draw Student Name (Switched to modern Sans-Serif to match reference)
            ctx.font = "bold 85px 'Poppins', sans-serif";
            ctx.fillText(fullName, canvas.width / 2, canvas.height * 0.485);

            // 2. Draw Description (Optimized spacing and size)
            ctx.fillStyle = "#334155";
            drawWrappedText(description, canvas.width / 2, canvas.height * 0.57, canvas.width * 0.65, 54);

            // 3. Draw Signatures & Labels
            ctx.textAlign = "center";
            ctx.fillStyle = "#1e293b";

            // --- Left Signature (President - Fixed Image) ---
            if (presImg) {
                const sWidth = 400; // Increased from 350
                const sHeight = (presImg.height / presImg.width) * sWidth;
                // Lowered by 25px from 0.81
                ctx.drawImage(presImg, canvas.width * 0.28 - sWidth / 2, (canvas.height * 0.81 + 25) - sHeight, sWidth, sHeight);
            } else {
                await document.fonts.load("400 110px 'Mrs Saint Delafield'");
                ctx.font = "400 110px 'Mrs Saint Delafield', cursive";
                ctx.fillStyle = "#1e40af";
                ctx.fillText(leftSignatureName || "Muhammad Ilyas", canvas.width * 0.28, canvas.height * 0.81);
            }

            // --- Right Signature (Club Lead - Dynamic Image) ---
            if (leadImg) {
                const sWidth = 400; // Increased to 400 to match President
                const sHeight = (leadImg.height / leadImg.width) * sWidth;
                // Lowered by 45px from 0.81 to sit closer to the line
                ctx.drawImage(leadImg, canvas.width * 0.72 - sWidth / 2, (canvas.height * 0.81 + 45) - sHeight, sWidth, sHeight);
            } else {
                await document.fonts.load("400 110px 'Mrs Saint Delafield'");
                ctx.font = "400 110px 'Mrs Saint Delafield', cursive";
                ctx.fillStyle = "#1e40af";
                ctx.fillText(rightSignatureName, canvas.width * 0.72, canvas.height * 0.81);
            }

            // --- Dynamic Labels (Role Titles) ---
            ctx.textAlign = "center";
            ctx.font = "bold 30px sans-serif"; // Using generic sans-serif for better template match
            ctx.fillStyle = "#0f172a";

            // Note: President Label is already in the background image.
            // We match its style and vertical alignment for the Lead Role.

            // Draw Dynamic Lead Role
            const labelX = canvas.width * 0.72;
            const labelY = canvas.height * 0.855; // Lowered slightly to match President's gap

            ctx.fillText(rightSignatureRole || "Club Lead", labelX, labelY);

            await drawQr(canvas, code, { x: 0.115, y: 0.83, size: 0.085 });

            if (onReady && !hasCalledReady.current) {
                hasCalledReady.current = true;
                onReady(canvas.toDataURL("image/png"));
            }
        };
    }, [fullName, description, leftSignatureName, rightSignatureName, rightSignatureRole, leadSignatureUrl, presidentSignatureUrl, code, onReady]);

    return (
        <canvas
            ref={canvasRef}
            className={`w-full h-auto border border-gray-200 rounded-lg shadow-inner bg-white ${isPreview ? 'block' : 'hidden'}`}
            style={{ display: isPreview ? "block" : "none" }}
        />
    );
}
