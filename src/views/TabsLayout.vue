<template>
    <ion-page>
        <ion-tabs>
            <ion-router-outlet />
            <ion-tab-bar slot="bottom" class="custom-tab-bar">
                <ion-tab-button tab="encrypt" href="/tabs/encrypt">
                    <ion-icon :icon="lockClosedOutline" />
                    <ion-label>Cifrar</ion-label>
                </ion-tab-button>
                <ion-tab-button tab="decrypt" href="/tabs/decrypt">
                    <ion-icon :icon="lockOpenOutline" />
                    <ion-label>Descifrar</ion-label>
                </ion-tab-button>
            </ion-tab-bar>
        </ion-tabs>
    </ion-page>
</template>

<script setup lang="ts">
import {
    IonPage,
    IonTabs,
    IonTabBar,
    IonTabButton,
    IonIcon,
    IonLabel,
    IonRouterOutlet,
} from "@ionic/vue";
import { lockClosedOutline, lockOpenOutline } from "ionicons/icons";
</script>

<style scoped>
.custom-tab-bar {
    --border: none;
    box-shadow: 0 -2px 12px rgba(0, 0, 0, 0.06);
    padding-bottom: env(safe-area-inset-bottom, 0);
}

ion-tab-button {
    --color: var(--ion-color-medium);
    --color-selected: var(--ion-color-primary);
    font-weight: 600;
}
</style>
