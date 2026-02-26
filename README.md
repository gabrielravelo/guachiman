# Guachimán 🔐

Aplicación móvil para **cifrar y descifrar archivos PDF** de forma completamente local, sin enviar datos a ningún servidor. Construida con Ionic Framework, Vue.js y TypeScript, utilizando la Web Crypto API nativa del navegador.

## Características

- **Cifrado AES-256-GCM** con derivación de clave mediante PBKDF2 (SHA-256, 100.000 iteraciones)
- **100% local** — los archivos nunca salen del dispositivo
- **Sin dependencias criptográficas externas** — usa exclusivamente la Web Crypto API del navegador
- **Multiplataforma** — funciona en Android y navegadores web
- **Previsualización de PDF** en navegador tras descifrar
- **Descarga directa** a la carpeta de Descargas en Android

## Tecnologías

| Categoría       | Tecnología                                              |
| --------------- | ------------------------------------------------------- |
| Framework UI    | Ionic 8 + Vue 3 (Composition API)                       |
| Lenguaje        | TypeScript 5                                            |
| Criptografía    | Web Crypto API (PBKDF2 + AES-256-GCM)                   |
| Build           | Vite 5                                                  |
| Nativo          | Capacitor 8                                             |
| Plugins nativos | @capacitor/filesystem, @capacitor-community/file-opener |

## Requisitos previos

- Node.js 18+
- Android Studio (para compilar en Android)
- JDK 17+

## Instalación

```bash
git clone https://github.com/tu-usuario/guachiman.git
cd guachiman
npm install
```

## Desarrollo

```bash
# Servidor de desarrollo web
npm run dev

# Compilar para producción
npm run build
```

## Despliegue en Android

```bash
# Compilar y sincronizar con Android
npm run build
npx cap sync android

# Ejecutar en emulador o dispositivo conectado
npx cap run android

# Abrir en Android Studio
npx cap open android
```

## Generar APK

```bash
cd android

# APK de depuración
./gradlew assembleDebug

# APK de release
./gradlew assembleRelease
```

El APK generado se encuentra en `android/app/build/outputs/apk/`.

## Cómo funciona

### Cifrado

1. El usuario selecciona un archivo PDF
2. Ingresa una contraseña y la confirma
3. Se genera un **salt aleatorio** de 16 bytes y un **IV** de 12 bytes
4. La contraseña se deriva con **PBKDF2** (SHA-256, 100.000 iteraciones) para obtener una clave AES de 256 bits
5. El archivo se cifra con **AES-256-GCM**
6. El resultado se empaqueta como: `[Salt (16B)] [IV (12B)] [Ciphertext]`
7. Se descarga como archivo `.encrypted`

### Descifrado

1. El usuario selecciona un archivo `.encrypted`
2. Ingresa la contraseña original
3. Se extraen el salt y el IV del archivo
4. Se re-deriva la clave con PBKDF2 usando el salt extraído
5. Se descifra con AES-256-GCM
6. El PDF original se puede previsualizar o descargar

## Estructura del proyecto

```
src/
├── services/
│   ├── crypto.service.ts    # Lógica de cifrado/descifrado (Web Crypto API)
│   └── file.service.ts      # Guardado y apertura de archivos (nativo/web)
├── views/
│   ├── EncryptPage.vue      # Página de cifrado
│   ├── DecryptPage.vue      # Página de descifrado
│   └── TabsLayout.vue       # Layout con pestañas
├── router/
│   └── index.ts             # Configuración de rutas
└── theme/
    └── variables.css        # Tema personalizado
```

## Licencia

MIT
