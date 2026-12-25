# Movimiento de Agencia (Semana)

- [x] Mostrar navegación compartida de los cuatro CRUD en la barra lateral; enlaces, vista activa y botones comprobados en escritorio y móvil con respuestas aisladas.

- [x] Crear CRUD de grupos, socios/agencias y actividades con asignaciones por agencia y permisos de sesión.
- [x] Comprobar en navegador captura, cálculos, selector, CRUD y asignaciones con respuestas simuladas; comprobar las cuatro páginas sin sesión. No se modificaron datos reales.
- [x] Corregir salida de Vercel: Nitro genera funciones y archivos estáticos; sw.js se genera en .vercel/output/static y activa en navegador aislado.
- [x] Verificar impresión de 14 columnas, captura móvil, cierre de sesión y pruebas automatizadas.
- [ ] Validar login real en Vercel: requiere credenciales del conector y JWT_SECRET configuradas en Vercel, nuevo despliegue y cuenta de prueba; si persiste, registro de ejecución sin secretos. DATABASE_URL no se utiliza, por requisito de acceso exclusivo mediante el conector Neon.
- [ ] Validar instalación en Vercel publicado: requiere despliegue actualizado y dominio accesible sin redirección de Vercel Authentication. Comprobación local de manifiesto, iconos, worker y exclusión de API/navegación completada.
- [ ] Validar asignaciones reales: Neon contiene cero relaciones; el propietario debe indicar/asignar las actividades correctas sin inventar relaciones.
