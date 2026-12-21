import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'

// GitHub Pages no conoce las rutas de React: un link directo a /category/<x> daba 404 y
// redirigía al inicio. Al terminar el build se copia index.html en cada ruta de categoría
// (responde 200, sin redirección) y como 404.html para cualquier otra ruta.
function pagesRoutes() {
    let out = path.resolve('dist');
    return {
        name: 'pages-routes',
        apply: 'build',
        configResolved(cfg) { out = path.resolve(cfg.root, cfg.build.outDir); },
        closeBundle() {
            const html = path.join(out, 'index.html');
            if (!fs.existsSync(html)) return;
            const src = fs.readFileSync('src/utils/categories.js', 'utf8');
            const order = src.match(/CATEGORIES_ORDER\s*=\s*\[([^\]]*)\]/);
            const keys = order ? [...order[1].matchAll(/["']([^"']+)["']/g)].map((m) => m[1]) : [];
            for (const key of keys) {
                const dir = path.join(out, 'category', key);
                fs.mkdirSync(dir, { recursive: true });
                fs.copyFileSync(html, path.join(dir, 'index.html'));
            }
            fs.copyFileSync(html, path.join(out, '404.html'));
        },
    };
}

// https://vite.dev/config/
export default defineConfig({
    plugins: [react(), pagesRoutes()],
    base: "/portfolio/",
    assetsInclude: ['**/*.glb', '**/*.gltf'],
    build: {
        assetsInlineLimit: 0, // Don't inline any assets
        rollupOptions: {
            output: {
                manualChunks: {
                    three: ['three']
                }
            }
        }
    }
})
