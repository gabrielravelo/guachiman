import { Capacitor } from "@capacitor/core";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { FileOpener } from "@capacitor-community/file-opener";

function isNative(): boolean {
    return Capacitor.isNativePlatform();
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    const chunks: string[] = [];
    const chunkSize = 8192;
    for (let i = 0; i < bytes.byteLength; i += chunkSize) {
        const chunk = bytes.subarray(i, i + chunkSize);
        chunks.push(String.fromCodePoint(...chunk));
    }
    return btoa(chunks.join(""));
}

export async function saveFileToDevice(
    blob: Blob,
    fileName: string,
): Promise<string> {
    if (!isNative()) {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(link.href);
        return fileName;
    }

    const buffer = await blob.arrayBuffer();
    const base64Data = arrayBufferToBase64(buffer);

    const result = await Filesystem.writeFile({
        path: `Download/${fileName}`,
        data: base64Data,
        directory: Directory.ExternalStorage,
        recursive: true,
    });

    return result.uri;
}

export async function openPdfWithSystem(
    pdfBuffer: ArrayBuffer,
    fileName: string,
): Promise<void> {
    if (!isNative()) {
        const blob = new Blob([pdfBuffer], { type: "application/pdf" });
        const url = URL.createObjectURL(blob);
        globalThis.open(url, "_blank");
        return;
    }

    const base64Data = arrayBufferToBase64(pdfBuffer);

    const result = await Filesystem.writeFile({
        path: fileName,
        data: base64Data,
        directory: Directory.Cache,
    });

    await FileOpener.open({
        filePath: result.uri,
        contentType: "application/pdf",
    });
}

export function isPlatformNative(): boolean {
    return isNative();
}
