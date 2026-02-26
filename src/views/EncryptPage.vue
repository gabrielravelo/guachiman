<template>
    <ion-page>
        <ion-header :translucent="true">
            <ion-toolbar>
                <ion-title>Cifrar PDF</ion-title>
            </ion-toolbar>
        </ion-header>

        <ion-content :fullscreen="true" class="ion-padding">
            <ion-header collapse="condense">
                <ion-toolbar>
                    <ion-title size="large">Cifrar PDF</ion-title>
                </ion-toolbar>
            </ion-header>

            <div class="hero-section">
                <div class="hero-icon">
                    <ion-icon :icon="shieldCheckmarkOutline" />
                </div>
                <p class="hero-text">
                    Protege tus documentos PDF con cifrado AES-256-GCM de grado
                    militar. Todo el proceso se realiza localmente en tu
                    dispositivo.
                </p>
            </div>

            <ion-card class="main-card">
                <ion-card-content>
                    <div class="section-label">
                        <ion-icon :icon="documentOutline" />
                        <span>Archivo</span>
                    </div>

                    <input
                        ref="fileInputRef"
                        type="file"
                        accept="application/pdf"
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
                            selectedFileName || "Toca para seleccionar un PDF"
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
                            label="Contraseña de cifrado"
                            label-placement="floating"
                            placeholder="Mínimo 4 caracteres"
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

                    <ion-item lines="full" class="input-item">
                        <ion-input
                            v-model="confirmPassword"
                            :type="showPassword ? 'text' : 'password'"
                            label="Confirmar contraseña"
                            label-placement="floating"
                            placeholder="Repite la contraseña"
                            :clear-input="true"
                        />
                    </ion-item>

                    <div
                        v-if="
                            password &&
                            confirmPassword &&
                            password !== confirmPassword
                        "
                        class="password-mismatch"
                    >
                        <ion-icon :icon="alertCircleOutline" />
                        <span>Las contraseñas no coinciden</span>
                    </div>

                    <ion-button
                        expand="block"
                        class="action-button ion-margin-top"
                        :disabled="!canEncrypt"
                        @click="performEncryption"
                        shape="round"
                        size="large"
                    >
                        <ion-icon :icon="lockClosedOutline" slot="start" />
                        Cifrar Archivo
                    </ion-button>
                </ion-card-content>
            </ion-card>

            <ion-card v-if="encryptedBlob" class="success-card">
                <ion-card-content>
                    <div class="success-content">
                        <ion-icon
                            :icon="checkmarkCircleOutline"
                            class="success-icon"
                        />
                        <h2>¡Cifrado Exitoso!</h2>
                        <p>
                            Tu archivo ha sido cifrado con AES-256-GCM. Guarda
                            el archivo y recuerda tu contraseña.
                        </p>
                        <ion-button
                            expand="block"
                            @click="downloadEncryptedFile"
                            shape="round"
                            size="large"
                        >
                            <ion-icon :icon="downloadOutline" slot="start" />
                            Descargar Archivo Cifrado
                        </ion-button>
                    </div>
                </ion-card-content>
            </ion-card>

            <ion-loading
                :is-open="isProcessing"
                message="Cifrando tu archivo..."
                spinner="crescent"
            />

            <ion-toast
                :is-open="toastState.open"
                :message="toastState.message"
                :color="toastState.color"
                :duration="3000"
                position="top"
                @didDismiss="toastState.open = false"
            />
        </ion-content>
    </ion-page>
</template>

<script setup lang="ts">
import { ref, computed, reactive } from "vue";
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
    documentOutline,
    lockClosedOutline,
    downloadOutline,
    eyeOutline,
    eyeOffOutline,
    shieldCheckmarkOutline,
    cloudUploadOutline,
    checkmarkCircleOutline,
    keyOutline,
    alertCircleOutline,
} from "ionicons/icons";
import { encryptFile } from "@/services/crypto.service";
import { saveFileToDevice } from "@/services/file.service";

const fileInputRef = ref<HTMLInputElement | null>(null);
const selectedFile = ref<File | null>(null);
const selectedFileName = ref("");
const selectedFileSize = ref("");
const password = ref("");
const confirmPassword = ref("");
const showPassword = ref(false);
const isProcessing = ref(false);
const encryptedBlob = ref<Blob | null>(null);

const toastState = reactive({
    open: false,
    message: "",
    color: "danger",
});

const canEncrypt = computed(() => {
    return (
        selectedFile.value !== null &&
        password.value.length >= 4 &&
        password.value === confirmPassword.value
    );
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
        encryptedBlob.value = null;
    }
}

function showToast(message: string, color = "danger") {
    toastState.message = message;
    toastState.color = color;
    toastState.open = true;
}

async function performEncryption() {
    if (!selectedFile.value) return;

    if (password.value !== confirmPassword.value) {
        showToast("Las contraseñas no coinciden.");
        return;
    }

    isProcessing.value = true;
    encryptedBlob.value = null;

    try {
        const fileBuffer = await selectedFile.value.arrayBuffer();
        encryptedBlob.value = await encryptFile(fileBuffer, password.value);
        showToast("¡Archivo cifrado exitosamente!", "success");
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

async function downloadEncryptedFile() {
    if (!encryptedBlob.value) return;

    const baseName = selectedFileName.value.replace(/\.pdf$/i, "");
    const fileName = `${baseName}.encrypted`;

    try {
        await saveFileToDevice(encryptedBlob.value, fileName);
        showToast(`Guardado en: Descargas/${fileName}`, "success");
    } catch (error: unknown) {
        const message =
            error instanceof Error
                ? error.message
                : "Error al guardar el archivo.";
        showToast(message);
    }
}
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
        var(--ion-color-primary),
        var(--ion-color-primary-shade)
    );
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 12px;
    box-shadow: 0 4px 16px rgba(var(--ion-color-primary-rgb), 0.3);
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
    color: var(--ion-color-primary);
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

.password-mismatch {
    display: flex;
    align-items: center;
    gap: 6px;
    color: var(--ion-color-danger);
    font-size: 13px;
    margin-top: 4px;
    padding-left: 4px;
}

.password-mismatch ion-icon {
    font-size: 16px;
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
</style>
