import { setWorkerUrl } from 'maplibre-gl'
// Vite empaqueta el worker (con sus imports) y devuelve su URL en /assets.
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'

// maplibre-gl 6 calcula la URL del worker en runtime (`./maplibre-gl-worker.mjs`),
// archivo que Vite no emite: en producción daba 404/HTML y "Worker failed to load".
setWorkerUrl(workerUrl)
