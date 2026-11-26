# Verificación de ClotheMe 2.0 — fase 1

Fecha de la revisión local: 3 de noviembre de 2026.

## Pruebas automatizadas ejecutadas

- [x] `npm run type-check`.
- [x] `npx expo export --platform web` (317 módulos; exportación completada en `dist/`).
- [x] `npx expo install --check` (dependencias compatibles con Expo SDK 57).
- [x] `npm audit --omit=dev` (0 avisos críticos después de fijar `shell-quote` 1.11.0).

La auditoría conserva 13 avisos transitivos del toolchain de Expo 57 (2 altos, 9 moderados y 2 bajos). La corrección automática ofrecida requiere subir a Expo 58, por lo que queda fuera de esta fase. No se ejecutó `npm audit fix --force`.

## Revisión estática ejecutada

- [x] El cliente solo lee `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- [x] No existe flujo cliente de `signUp`.
- [x] La migración crea un bucket privado y habilita RLS para tabla y objetos.
- [x] Las rutas de fotos comienzan con el UUID del usuario autenticado.
- [x] Las operaciones pendientes usan referencias y rutas estables para admitir reintentos.
- [x] La importación usa `legacy:<id>` y no elimina `@clotheme/wardrobe-items` ni sus imágenes originales.

## Pendiente: requiere proyecto y credenciales de Supabase

- [ ] Aplicar la migración en un proyecto de prueba.
- [ ] Crear dos cuentas desde Authentication > Users con el registro público desactivado.
- [ ] Confirmar que la sesión persiste después de cerrar y volver a abrir la app.
- [ ] Confirmar que cerrar sesión elimina el acceso al armario.
- [ ] Con la cuenta B, comprobar que no se leen ni modifican filas o fotos de la cuenta A.
- [ ] Comprobar que las URLs firmadas dejan de funcionar después de su vencimiento.
- [ ] Simular un fallo entre Storage y Postgres, recuperar la conexión y tocar **Actualizar**.
- [ ] Simular un fallo al borrar la foto después de borrar la fila y confirmar la limpieza posterior.

## Pendiente: requiere dispositivos

- [ ] Android: tomar una foto, elegir una foto, denegar permisos y reintentarlos.
- [ ] iOS: tomar una foto HEIC, confirmar su conversión a JPEG y verla en web.
- [ ] Web: elegir archivo y probar **Tomar foto** en un navegador/dispositivo compatible.
- [ ] Rechazar un archivo no compatible y una imagen original mayor a 20 MB.
- [ ] Revisar la cuadrícula en teléfono, tablet y laptop.
- [ ] Probar edición de categoría y de cada muestra de color.
- [ ] Probar filtros y estados vacíos.
- [ ] Confirmar y cancelar una eliminación en móvil y web.

## Pendiente: prueba principal entre celular y laptop

- [ ] Iniciar sesión con la misma cuenta en ambos dispositivos.
- [ ] Guardar una prenda desde el celular.
- [ ] Abrir o actualizar la app web en la laptop.
- [ ] Confirmar que aparecen la fila, la foto, la categoría y el color.
- [ ] Editar desde la laptop y comprobar el cambio en el celular después de actualizar.

## Pendiente: migración desde ClotheMe 1.x

- [ ] En el dispositivo o navegador original, detectar prendas en `@clotheme/wardrobe-items`.
- [ ] Cancelar la confirmación y comprobar que no se sube nada.
- [ ] Importar y confirmar que las copias locales permanecen.
- [ ] Interrumpir la importación, reintentar y comprobar que no hay duplicados.
- [ ] Probar una URI local ausente y confirmar que se muestra su categoría e identificador.
