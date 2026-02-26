const SALT_LENGTH = 16;
const IV_LENGTH = 12;
const PBKDF2_ITERATIONS = 100_000;
const KEY_LENGTH = 256;

function getSubtleCrypto(): SubtleCrypto {
    const subtle = globalThis.crypto?.subtle;
    if (!subtle) {
        throw new Error(
            "La API Web Crypto no está disponible. " +
                "Asegúrate de usar HTTPS o un contexto seguro. " +
                "Para desarrollo, usa: ionic cap run android -l (sin --external).",
        );
    }
    return subtle;
}

async function deriveKey(
    password: string,
    salt: Uint8Array,
): Promise<CryptoKey> {
    const subtle = getSubtleCrypto();
    const encoder = new TextEncoder();
    const keyMaterial = await subtle.importKey(
        "raw",
        encoder.encode(password),
        "PBKDF2",
        false,
        ["deriveKey"],
    );

    return subtle.deriveKey(
        {
            name: "PBKDF2",
            salt: salt as BufferSource,
            iterations: PBKDF2_ITERATIONS,
            hash: "SHA-256",
        },
        keyMaterial,
        { name: "AES-GCM", length: KEY_LENGTH },
        false,
        ["encrypt", "decrypt"],
    );
}

export async function encryptFile(
    fileBuffer: ArrayBuffer,
    password: string,
): Promise<Blob> {
    const subtle = getSubtleCrypto();
    const salt = globalThis.crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
    const iv = globalThis.crypto.getRandomValues(new Uint8Array(IV_LENGTH));
    const key = await deriveKey(password, salt);

    const encryptedData = await subtle.encrypt(
        { name: "AES-GCM", iv },
        key,
        fileBuffer,
    );

    const resultBuffer = new Uint8Array(
        SALT_LENGTH + IV_LENGTH + encryptedData.byteLength,
    );
    resultBuffer.set(salt, 0);
    resultBuffer.set(iv, SALT_LENGTH);
    resultBuffer.set(new Uint8Array(encryptedData), SALT_LENGTH + IV_LENGTH);

    return new Blob([resultBuffer], { type: "application/octet-stream" });
}

export async function decryptFile(
    encryptedBuffer: ArrayBuffer,
): Promise<{ salt: Uint8Array; iv: Uint8Array; ciphertext: ArrayBuffer }> {
    const data = new Uint8Array(encryptedBuffer);

    if (data.byteLength < SALT_LENGTH + IV_LENGTH + 1) {
        throw new Error(
            "El archivo es demasiado pequeño para ser un archivo cifrado válido.",
        );
    }

    const salt = data.slice(0, SALT_LENGTH);
    const iv = data.slice(SALT_LENGTH, SALT_LENGTH + IV_LENGTH);
    const ciphertext = data.slice(SALT_LENGTH + IV_LENGTH).buffer;

    return { salt, iv, ciphertext };
}

export async function decryptWithPassword(
    encryptedBuffer: ArrayBuffer,
    password: string,
): Promise<ArrayBuffer> {
    const subtle = getSubtleCrypto();
    const { salt, iv, ciphertext } = await decryptFile(encryptedBuffer);
    const key = await deriveKey(password, salt);

    try {
        return await subtle.decrypt(
            { name: "AES-GCM", iv: iv as BufferSource },
            key,
            ciphertext,
        );
    } catch {
        throw new Error(
            "La contraseña es incorrecta o el archivo está corrupto.",
        );
    }
}
