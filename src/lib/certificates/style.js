// Look of the movable text blocks on template certificates.
export const FONTS = {
    sans: { label: "Modern (Poppins)", family: "'Poppins', sans-serif" },
    plain: { label: "Plain (Arial)", family: "Arial, Helvetica, sans-serif" },
    serif: { label: "Classic (Playfair)", family: "'Playfair Display', Georgia, serif" },
    script: { label: "Script (Great Vibes)", family: "'Great Vibes', cursive" },
};

export const familyOf = (font) => (FONTS[font] || FONTS.sans).family;

// Where a line of this width starts, for text anchored at x (centre of a box).
export const lineStart = (align, x, boxWidth, lineWidth) =>
    align === "left" ? x - boxWidth / 2 : align === "right" ? x + boxWidth / 2 - lineWidth : x - lineWidth / 2;
