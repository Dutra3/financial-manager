// Largest centered square inside a w x h image.
export const coverCrop = (width: number, height: number) => {
    const side = Math.min(width, height);
    return { sx: (width - side) / 2, sy: (height - side) / 2, side };
};

// Crops to a centered square and re-encodes as a small JPEG so photos stay light in the database.
export const resizeToJpeg = async (file: File, size = 256): Promise<Blob> => {
    const bitmap = await createImageBitmap(file);
    const { sx, sy, side } = coverCrop(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    canvas.getContext("2d")!.drawImage(bitmap, sx, sy, side, side, 0, 0, size, size);
    bitmap.close();
    return new Promise((resolve, reject) =>
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not process the image."))), "image/jpeg", 0.85));
};
