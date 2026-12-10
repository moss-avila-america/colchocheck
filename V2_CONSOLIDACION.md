# Consolidación ColchoCheck 2 → ColchoCheck V2
Fecha: 10 de diciembre de 2026.

## Decisión
- UI de referencia: `moss-avila-america/colchocheck_2` (`index.html`). Conservar ícono, paleta, login de dos columnas y lenguaje visual.
- Backend activo: Supabase **ColchoCheck V2** `hftqkghnloqsmuioiquq`, ya existente en organización ColchoCheck (Free).
- Nunca se creó un tercer proyecto. El proyecto original `sphvdggfbbsdfvaaelnx` se conserva y no se modifica.
- La app local `colchocheck_2` se conserva sin redirecciones ni sobrescrituras: localStorage e IndexedDB contienen información por dispositivo que debe exportarse antes de cualquier retiro.
- La nueva interfaz consolidada vive en `pwa/v2/`. No altera `pwa/index.html` de ColchoCheck original.

## Implementado
1. Reutilización del CSS y del ícono original de ColchoCheck 2, sin reprogramar sus contraseñas locales.
2. Supabase Auth: nuevo login por correo y contraseña, altas piloto limitadas a sucursal ficticia, perfil real por RLS.
3. Visitas: entrada y salida con selfie privada, GPS, precisión, domicilio aproximado y mapa OpenStreetMap; conserva hora de servidor en PostgreSQL.
4. Sucursales: directorio de 125 sucursales existentes + 1 sucursal ficticia. 76 coordenadas del catálogo ColchoCheck 2 coinciden por código y nombre; se copiaron como **pendientes de validación**, sin activar geocerca.
5. Metas: 125 registros importados de referencia, exclusivamente del periodo **noviembre 2026**, corte **11/nov/2026**. No presentarlos como ventas de diciembre.
6. Nuevas tablas con RLS: `ccv2_sales`, `ccv2_schedule`, `ccv2_warranties`. Módulos de consulta y formularios iniciales ya conectados.
7. Supervisión: resumen de visitas accesibles por RLS, condicionado al perfil; funciones avanzadas siguen pendientes.
8. Validaciones: SQL, PostgREST activo, rechazo a sesiones no autorizadas, simulación de sesión promotor, validación sintáctica del cliente y render de módulos mediante mocks.

## Pendientes antes de proclamar producción completa
- Validar el login/confirmación del correo, la fotografía GPS y el ciclo de visita completa desde iPhone y Android, con cuenta de prueba real.
- Asignar a una cuenta verificada el perfil de administrador; nunca promocionar automáticamente a un usuario desconocido.
- Verificar direcciones GPS de las tiendas con la red comercial antes de activar el límite de geocerca 100 m.
- Completar calendario operativo mensual y agenda supervisor 10 visitas/día, incidencias, aprobaciones, pausas, garantías con evidencias de 6 fotos, importación/descarga Excel, reporte de cobertura, auditoría.
- Revisar y configurar Auth > URL Configuration en Supabase para confirmar correo en URL V2 publicada.
- Revisar el aviso de seguridad de Supabase 'Leaked Password Protection Disabled'; habilitar si disponible según plan.
- Preparar una migración específica de los datos locales guardados en cada navegador **solo** después de exportar, revisar y depurar un respaldo JSON; no copiar hashes o contraseñas.
- Revisar proveedor de geocodificación: Nominatim público y mapas OSM son adecuados para un piloto de bajo volumen sujeto a sus condiciones; plan de proveedor dedicado para escala.

## Regla de corte y reversión
- No borrar los repositorios ni la base anterior.
- Si V2 falla, Git permite revertir la integración sin eliminar cuentas o visitas.
- Nunca usar claves de servicio/secretas en JavaScript público.
- Fase actual: piloto integrado, no despliegue de operación masiva.

## Esquema y origen de datos
La migración DDL está versionada en `supabase/migrations/20261210_ccv2_commercial_modules.sql`.
El código base de referencia contiene datos precargados que pueden incluir usuarios; para la transición se filtraron **únicamente** sucursales, GPS y datos históricos comerciales. No se trasladaron cuentas, perfiles ni contraseñas.

## Proyectos
- Proyecto anterior ColchoCheck-GNC: `sphvdggfbbsdfvaaelnx`, preservado.
- Supabase ColchoCheck V2: `hftqkghnloqsmuioiquq`, restaurado de pausa y conectado.
