# Configuración de Supabase para ClotheMe 2.0

Esta fase usa solamente la URL del proyecto y la clave **Publishable** en el cliente. No uses la clave `service_role`: evita RLS y nunca debe incluirse en una app Expo o en una exportación web.

## 1. Crear y preparar el proyecto

1. Crea un proyecto desde el [panel de Supabase](https://supabase.com/dashboard).
2. Abre **SQL Editor**.
3. Copia y ejecuta el contenido de `supabase/migrations/202611030001_cloud_wardrobe.sql`.

Si el proyecto está vinculado con Supabase CLI, la alternativa versionada es:

```bash
supabase link --project-ref TU_PROJECT_REF
supabase db push
```

La migración crea:

- `public.clothing_items`, con propietario, referencia idempotente, categoría, color opcional, ruta de foto y fechas;
- el bucket privado `wardrobe-photos`, limitado a JPEG de 8 MB;
- políticas RLS de `select`, `insert`, `update` y `delete` para que `auth.uid()` solo opere dentro de su cuenta;
- políticas equivalentes en `storage.objects`, restringidas al primer directorio de la ruta: `<auth.uid()>/...`.

## 2. Mantener cerrado el registro público

1. En **Authentication**, conserva habilitado el proveedor **Email**.
2. En la configuración general de Auth, desactiva **Allow new users to sign up**.
3. Confirma que **Allow anonymous sign-ins** también esté desactivado.
4. En **Authentication > Users**, usa **Add user** para crear manualmente la cuenta personal con correo y contraseña. Marca el correo como confirmado si el panel ofrece esa opción.

La aplicación solo implementa `signInWithPassword`; no llama a `signUp`. Desactivar el registro en Supabase es la protección del servidor y evita que alguien cree cuentas llamando a la API directamente.

Para probar el aislamiento crea temporalmente una segunda cuenta desde el mismo panel. El registro público puede permanecer desactivado durante toda la prueba.

## 3. Variables de Expo

Desde **Connect** en Supabase copia:

- Project URL;
- Publishable key (`sb_publishable_...`).

Después crea `.env` a partir de `.env.example`:

```env
EXPO_PUBLIC_SUPABASE_URL=https://TU_PROJECT_REF.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_REEMPLAZAR
```

Reinicia Expo con caché limpio después de cambiar estas variables:

```bash
npx expo start -c
```

## 4. Verificar dos cuentas y RLS

Usa una cuenta A y una cuenta B creadas desde el panel:

1. Inicia sesión como A en ClotheMe y guarda una prenda.
2. Copia desde Table Editor su `id`, `photo_path` y `owner_id`.
3. Cierra sesión e inicia como B. El armario de A no debe aparecer.
4. Con la sesión de B, intenta actualizar el `id` de A mediante el cliente de Supabase. La respuesta debe contener cero filas y la fila debe conservar sus valores.
5. Con B, intenta crear una URL firmada para el `photo_path` de A y eliminar esa ruta. No debe poder leerla ni borrarla.
6. Vuelve a A, toca **Actualizar** y confirma que la fila y la foto siguen presentes.

También puedes auditar el acceso a la tabla desde SQL Editor. Sustituye los UUID y ejecuta cada bloque dentro de una transacción para no conservar cambios:

```sql
begin;
set local request.jwt.claims = '{"sub":"UUID_CUENTA_B","role":"authenticated"}';
set local role authenticated;

select *
from public.clothing_items
where id = 'UUID_PRENDA_DE_A';
-- Esperado para B: 0 filas.

update public.clothing_items
set category = 'Accesorio'
where id = 'UUID_PRENDA_DE_A'
returning id;
-- Esperado para B: 0 filas.

select name
from storage.objects
where bucket_id = 'wardrobe-photos'
  and name = 'RUTA_DE_FOTO_DE_A';
-- Esperado para B: 0 filas.

rollback;
```

Repite el bloque con el UUID de A. A debe ver su propia fila y ruta. No reutilices una URL firmada generada por A para esta prueba: por diseño, una URL firmada ya emitida funciona hasta su vencimiento de una hora.

## 5. Prueba principal entre dispositivos

1. Inicia sesión con la misma cuenta A en el celular y en la web de la laptop.
2. Desde el celular toca **Agregar prenda > Tomar foto**, elige categoría y color, y guarda.
3. En la laptop abre la app o toca **Actualizar**.
4. La nueva prenda y su foto deben aparecer.
5. Edita categoría o color en la laptop, actualiza el celular y confirma el cambio.
6. Borra la prenda y confirma desde el otro dispositivo que desaparecen la fila y la foto.

## Referencias oficiales

- [Supabase Auth con React Native](https://supabase.com/docs/guides/auth/quickstarts/react-native)
- [Control de acceso de Supabase Storage](https://supabase.com/docs/guides/storage/security/access-control)
- [Buckets privados y URLs firmadas](https://supabase.com/docs/guides/storage/buckets/fundamentals)
- [Expo ImagePicker 57](https://docs.expo.dev/versions/v57.0.0/sdk/imagepicker/)
- [Variables de entorno de Expo](https://docs.expo.dev/guides/environment-variables/)
