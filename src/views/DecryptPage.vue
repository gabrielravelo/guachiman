<template>
    <ion-page>
        <ion-header :translucent="true">
            <ion-toolbar>
                <ion-title>Descifrar PDF</ion-title>
            </ion-toolbar>
        </ion-header>

        <ion-content :fullscreen="true" class="ion-padding">
            <ion-header collapse="condense">
                <ion-toolbar>
                    <ion-title size="large">Descifrar PDF</ion-title>
                </ion-toolbar>
            </ion-header>

            <div class="hero-section">
                <div class="hero-icon">
                    <ion-icon :icon="lockOpenOutline" />
                </div>
                <p class="hero-text">
                    Recupera tus documentos PDF cifrados ingresando el archivo y
                    la contraseña correcta.
                </p>
            </div>

            <ion-card class="main-card">
                <ion-card-content>
                    <div class="section-label">
                        <ion-icon :icon="documentLockOutline" />
                        <span>Archivo cifrado</span>
                    </div>

                    <input
                        ref="fileInputRef"
                        type="file"
                        accept=".encrypted,application/octet-stream"
                        class="hidden-file-input"
                        @change="handleFileSelected"
                    />

                    <div
                        class="file-drop-zone"
                        :class="{ 'has-file': selectedFile }"
                        @click="triggerFileInput"
                    >
                        <ion-icon
                            :icon="
                                selectedFile
                                    ? checkmarkCircleOutline
                                    : cloudUploadOutline
                            "
                            class="drop-icon"
                        />
                        <span class="drop-text">{{
                            selectedFileName ||
                            "Toca para seleccionar un archivo .encrypted"
                        }}</span>
                        <span v-if="selectedFileSize" class="drop-size">{{
                            selectedFileSize
                        }}</span>
                    </div>

                    <div class="section-label ion-margin-top">
                        <ion-icon :icon="keyOutline" />
                        <span>Contraseña</span>
                    </div>

                    <ion-item lines="full" class="input-item">
                        <ion-input
                            v-model="password"
                            :type="showPassword ? 'text' : 'password'"
                            label="Contraseña de descifrado"
                            label-placement="floating"
                            placeholder="Ingresa la contraseña"
                            :clear-input="true"
                        />
                        <ion-button
                            fill="clear"
                            slot="end"
                            size="small"
                            @click="showPassword = !showPassword"
                        >
                            <ion-icon
                                :icon="
                                    showPassword ? eyeOffOutline : eyeOutline
                                "
                                slot="icon-only"
                            />
                        </ion-button>
                    </ion-item>

                    <ion-button
                        expand="block"
                        class="action-button ion-margin-top"
                        :disabled="!canDecrypt"
                        @click="performDecryption"
                        shape="round"
                        size="large"
                    >
                        <ion-icon :icon="lockOpenOutline" slot="start" />
                        Descifrar Archivo
                    </ion-button>
                </ion-card-content>
            </ion-card>

            <ion-card v-if="isDecrypted" class="success-card">
                <ion-card-content>
                    <div class="success-content">
                        <ion-icon
                            :icon="checkmarkCircleOutline"
                            class="success-icon"
                        />
                        <h2>¡Descifrado Exitoso!</h2>
                        <p>
                            Tu PDF ha sido recuperado correctamente. Puedes
                            previsualizarlo o descargarlo.
                        </p>

                        <div class="action-buttons">
                            <ion-button
                                expand="block"
                                @click="openPdfPreview"
                                shape="round"
                                fill="outline"
                            >
                                <ion-icon :icon="eyeOutline" slot="start" />
                                {{
                                    pdfPreviewUrl
                                        ? showingPreview
                                            ? "Ocultar Vista Previa"
                                            : "Ver PDF"
                                        : "Abrir PDF"
                                }}
                            </ion-button>

                            <ion-button
                                expand="block"
                                @click="downloadDecryptedFile"
                                shape="round"
                            >
                                <ion-icon
                                    :icon="downloadOutline"
                                    slot="start"
                                />
                                Guardar en Descargas
                            </ion-button>
                        </div>
                    </div>
                </ion-card-content>
            </ion-card>

            <div
                v-if="showingPreview && pdfPreviewUrl"
                class="pdf-preview-section"
            >
                <div class="section-label">
                    <ion-icon :icon="documentLockOutline" />
                    <span>Vista previa del documento</span>
                </div>
                <div class="pdf-preview-wrapper">
                    <iframe
                        :src="pdfPreviewUrl"
                        title="Vista previa del PDF descifrado"
                        class="pdf-iframe"
                    />
                </div>
            </div>

            <ion-loading
                :is-open="isProcessing"
                message="Descifrando tu archivo..."
                spinner="crescent"
            />

            <ion-toast
                :is-open="toastState.open"
                :message="toastState.message"
                :color="toastState.color"
                :duration="4000"
                position="top"
                @didDismiss="toastState.open = false"
            />
        </ion-content>
    </ion-page>
</template>

<script setup lang="ts">
import { ref, computed, reactive, onUnmounted } from "vue";
import {
    IonPage,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonCard,
    IonCardContent,
    IonButton,
    IonInput,
    IonItem,
    IonIcon,
    IonLoading,
    IonToast,
} from "@ionic/vue";
import {
    documentLockOutline,
    lockOpenOutline,
    downloadOutline,
    eyeOutline,
    eyeOffOutline,
    cloudUploadOutline,
    checkmarkCircleOutline,
    keyOutline,
} from "ionicons/icons";
import { decryptWithPassword } from "@/services/crypto.service";
import {
    saveFileToDevice,
    openPdfWithSystem,
    isPlatformNative,
} from "@/services/file.service";

const fileInputRef = ref<HTMLInputElement | null>(null);
const selectedFile = ref<File | null>(null);
const selectedFileName = ref("");
const selectedFileSize = ref("");
const password = ref("");
const showPassword = ref(false);
const isProcessing = ref(false);
const decryptedBuffer = ref<ArrayBuffer | null>(null);
const isDecrypted = ref(false);
const pdfPreviewUrl = ref<string | null>(null);
const showingPreview = ref(false);

const toastState = reactive({
    open: false,
    message: "",
    color: "danger",
});

const canDecrypt = computed(() => {
    return selectedFile.value !== null && password.value.length >= 4;
});

function formatFileSize(bytes: number): string {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(2) + " MB";
}

function triggerFileInput() {
    fileInputRef.value?.click();
}

function handleFileSelected(event: Event) {
    const target = event.target as HTMLInputElement;
    const file = target.files?.[0];
    if (file) {
        selectedFile.value = file;
        selectedFileName.value = file.name;
        selectedFileSize.value = formatFileSize(file.size);
        revokeCurrentState();
    }
}

function revokeCurrentState() {
    decryptedBuffer.value = null;
    isDecrypted.value = false;
    showingPreview.value = false;
    if (pdfPreviewUrl.value) {
        URL.revokeObjectURL(pdfPreviewUrl.value);
        pdfPreviewUrl.value = null;
    }
}

function showToast(message: string, color = "danger") {
    toastState.message = message;
    toastState.color = color;
    toastState.open = true;
}

async function performDecryption() {
    if (!selectedFile.value) return;

    isProcessing.value = true;
    revokeCurrentState();

    try {
        const encryptedArrayBuffer = await selectedFile.value.arrayBuffer();
        decryptedBuffer.value = await decryptWithPassword(
            encryptedArrayBuffer,
            password.value,
        );
        isDecrypted.value = true;

        if (!isPlatformNative()) {
            const blob = new Blob([decryptedBuffer.value], {
                type: "application/pdf",
            });
            pdfPreviewUrl.value = URL.createObjectURL(blob);
        }

        showToast("¡Archivo descifrado exitosamente!", "success");
    } catch (error: unknown) {
        const message =
            error instanceof Error
                ? error.message
                : "Ocurrió un error inesperado.";
        showToast(message);
    } finally {
        isProcessing.value = false;
    }
}

async function openPdfPreview() {
    if (!decryptedBuffer.value) return;

    if (pdfPreviewUrl.value) {
        showingPreview.value = !showingPreview.value;
        return;
    }

    const baseName = selectedFileName.value.replace(/\.encrypted$/i, "");
    try {
        await openPdfWithSystem(decryptedBuffer.value, `${baseName}.pdf`);
    } catch (error: unknown) {
        const message =
            error instanceof Error ? error.message : "Error al abrir el PDF.";
        showToast(message);
    }
}

async function downloadDecryptedFile() {
    if (!decryptedBuffer.value) return;

    const baseName = selectedFileName.value.replace(/\.encrypted$/i, "");
    const fileName = `${baseName}.pdf`;
    const blob = new Blob([decryptedBuffer.value], { type: "application/pdf" });

    try {
        await saveFileToDevice(blob, fileName);
        showToast(`Guardado en: Descargas/${fileName}`, "success");
    } catch (error: unknown) {
        const message =
            error instanceof Error
                ? error.message
                : "Error al guardar el archivo.";
        showToast(message);
    }
}

onUnmounted(() => {
    revokeCurrentState();
});
</script>

<style scoped>
.hero-section {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 24px 16px 8px;
    text-align: center;
}

.hero-icon {
    width: 72px;
    height: 72px;
    border-radius: 50%;
    background: linear-gradient(
        135deg,
        var(--ion-color-tertiary),
        var(--ion-color-tertiary-shade)
    );
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 12px;
    box-shadow: 0 4px 16px rgba(var(--ion-color-tertiary-rgb), 0.3);
}

.hero-icon ion-icon {
    font-size: 36px;
    color: #fff;
}

.hero-text {
    font-size: 14px;
    color: var(--ion-color-medium);
    line-height: 1.5;
    max-width: 320px;
    margin: 0;
}

.main-card {
    border-radius: 16px;
    box-shadow: 0 2px 16px rgba(0, 0, 0, 0.08);
}

.section-label {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: var(--ion-color-tertiary);
    margin-bottom: 8px;
    margin-top: 4px;
}

.section-label ion-icon {
    font-size: 16px;
}

.hidden-file-input {
    display: none;
}

.file-drop-zone {
    border: 2px dashed var(--ion-color-medium-tint);
    border-radius: 12px;
    padding: 28px 16px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    transition: all 0.2s ease;
    background: var(--ion-color-light);
}

.file-drop-zone:active {
    transform: scale(0.98);
}

.file-drop-zone.has-file {
    border-color: var(--ion-color-success);
    background: rgba(var(--ion-color-success-rgb), 0.06);
}

.drop-icon {
    font-size: 40px;
    color: var(--ion-color-medium);
}

.file-drop-zone.has-file .drop-icon {
    color: var(--ion-color-success);
}

.drop-text {
    font-size: 14px;
    color: var(--ion-color-dark);
    font-weight: 500;
    text-align: center;
    word-break: break-all;
}

.drop-size {
    font-size: 12px;
    color: var(--ion-color-medium);
}

.input-item {
    --border-radius: 8px;
    margin-bottom: 4px;
}

.action-button {
    margin-top: 16px;
    --box-shadow: 0 4px 12px rgba(var(--ion-color-primary-rgb), 0.3);
    font-weight: 600;
    letter-spacing: 0.3px;
}

.success-card {
    border-radius: 16px;
    background: linear-gradient(
        135deg,
        rgba(var(--ion-color-success-rgb), 0.08),
        rgba(var(--ion-color-success-rgb), 0.03)
    );
    border: 1px solid rgba(var(--ion-color-success-rgb), 0.2);
}

.success-content {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    padding: 8px 0;
}

.success-icon {
    font-size: 56px;
    color: var(--ion-color-success);
    margin-bottom: 8px;
}

.success-content h2 {
    margin: 0 0 8px;
    font-size: 20px;
    font-weight: 700;
    color: var(--ion-color-success-shade);
}

.success-content p {
    font-size: 14px;
    color: var(--ion-color-medium);
    margin: 0 0 16px;
    line-height: 1.5;
}

.action-buttons {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.pdf-preview-section {
    margin-top: 16px;
    margin-bottom: 24px;
}

.pdf-preview-wrapper {
    border-radius: 12px;
    overflow: hidden;
    border: 1px solid var(--ion-color-light-shade);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.pdf-iframe {
    width: 100%;
    height: 65vh;
    border: none;
    display: block;
}
</style>
