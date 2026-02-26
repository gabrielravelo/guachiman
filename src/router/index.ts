import { createRouter, createWebHistory } from "@ionic/vue-router";
import { RouteRecordRaw } from "vue-router";
import TabsLayout from "../views/TabsLayout.vue";

const routes: Array<RouteRecordRaw> = [
    {
        path: "/",
        redirect: "/tabs/encrypt",
    },
    {
        path: "/tabs/",
        component: TabsLayout,
        children: [
            {
                path: "",
                redirect: "/tabs/encrypt",
            },
            {
                path: "encrypt",
                name: "Encrypt",
                component: () => import("../views/EncryptPage.vue"),
            },
            {
                path: "decrypt",
                name: "Decrypt",
                component: () => import("../views/DecryptPage.vue"),
            },
        ],
    },
];

const router = createRouter({
    history: createWebHistory(import.meta.env.BASE_URL),
    routes,
});

export default router;
