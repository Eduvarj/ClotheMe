# ClotheMe 2.0 — fase 1

Armario privado creado con Expo SDK 57, React Native y TypeScript. Las prendas y sus fotos se guardan en Supabase y están disponibles en Android, iOS y web al iniciar sesión con la misma cuenta.

## Alcance de esta fase

- Inicio de sesión con correo y contraseña; no existe una pantalla de registro público.
- Sesión persistente y cierre de sesión.
- Prendas privadas por cuenta mediante Row Level Security (RLS).
- Fotos en un bucket privado, guardadas por ruta y mostradas con URLs firmadas temporales.
- Captura con cámara y selección de archivo o galería mediante Expo Image Picker.
- Validación, redimensionado y conversión de imágenes a JPEG antes de subirlas.
- Cuadrícula adaptable, categorías, filtros, edición, eliminación y color principal manual.
- Cola local de reintentos para guardar y borrar sin dejar operaciones a medias.
- Importación idempotente de `@clotheme/wardrobe-items`, sin borrar las copias locales.

No incluye colorimetría avanzada, pronóstico ni escaneo con IA. Esas funciones quedan para fases posteriores.

## Requisitos

- Node.js 22.13 o posterior (requisito de Expo SDK 57).
- Un proyecto de Supabase.
- Una cuenta creada manualmente en Supabase Auth.

## Instalación

```bash
npm install
```

Copia `.env.example` como `.env` y completa únicamente estas variables de cliente:

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_replace_me
```

Las variables `EXPO_PUBLIC_*` quedan visibles en la aplicación compilada. La clave publicable está diseñada para ese uso y la seguridad depende de Auth y RLS. No agregues una `service_role` ni otra clave secreta al cliente.

Aplica la migración [`supabase/migrations/202611030001_cloud_wardrobe.sql`](supabase/migrations/202611030001_cloud_wardrobe.sql) y sigue la guía completa de [`docs/supabase-setup.md`](docs/supabase-setup.md).

## Ejecución

```bash
npx expo start
```

Comandos útiles:

```bash
npm run android
npm run ios
npm run web
npm run type-check
npx expo export --platform web
```

## Consistencia y reintentos

Guardar una prenda requiere dos recursos: el objeto de Storage y la fila de `clothing_items`. ClotheMe registra primero una operación local con una ruta e identificador estables, sube la foto con `upsert` y después hace `upsert` de la fila. Si un paso falla, la operación permanece en cola y el botón **Actualizar** la repite sin crear otra prenda.

Al borrar, la fila se elimina primero y después su foto. Si Storage falla, queda una limpieza pendiente que se reintenta de forma idempotente. La interfaz recarga el armario al abrirse y también permite actualización manual o pull-to-refresh.

## Datos de ClotheMe 1.x

Después de iniciar sesión, la app revisa la clave local `@clotheme/wardrobe-items`. Antes de subir cualquier foto muestra cuántas prendas se pueden importar y cuáles perdieron su imagen local. La importación usa una referencia única `legacy:<id>`, conserva los datos originales y puede repetirse sin duplicados.

## Documentación y QA

- [Configuración y seguridad de Supabase](docs/supabase-setup.md)
- [Pruebas de la fase 1](docs/testing.md)
- [Entrega anterior v1.0.0](docs/release-v1.0.0.md)

## Autor

Jesus Eduardo Vazquez Rodriguez
