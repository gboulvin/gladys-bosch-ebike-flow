# Bosch eBike Flow

Bicicletas eléctricas Bosch eBike Flow: batería, autonomía y kilometraje.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Bosch eBike Flow** y haga clic en **Instalar**.
3. Espere a que el contenedor arranque: la integración aparece en la lista.

## Configuración

La integración usa la nube de Bosch eBike Flow (se requiere internet, no existe conexión local). Su contraseña de Bosch nunca pasa por Gladys.

1. Abra la pestaña **Configuración** y pulse **Iniciar sesión**.
2. Abra la dirección mostrada e inicie sesión con su cuenta Bosch. El navegador termina en una página que no puede mostrar, cuya dirección empieza por `onebikeapp-ios://`: copie esa dirección.
3. Péguela en **Dirección de inicio de sesión**, guarde y pulse **Terminar inicio de sesión**. La dirección solo vale una vez: empiece de nuevo si falla.
4. **Probar la nube Bosch** comprueba la conexión. Otros ajustes: el intervalo de actualización (la bicicleta informa cada 5 minutos) y el umbral de batería baja.

## Dispositivos

Cada bicicleta de su cuenta se descubre como un dispositivo con: nivel de batería (%), carga, energía restante (Wh), autonomía (km, mejor modo de asistencia) y kilometraje (km). La autonomía requiere un ConnectModule; sin él, los valores provienen de la última sincronización de la app Flow.

## Escenas y paneles

- **Activadores**: _Batería baja_ (nivel igual o inferior al umbral, variable `level`) y _Carga iniciada o detenida_ (variable `charging`), filtrables por bicicleta.
- **Acciones**: _Actualizar las bicicletas_ y _Leer la batería de una bicicleta_ (salidas `level`, `range`, `charging`).
- **Widget** _Estado de la bicicleta_: indicador de batería, autonomía y kilometraje de cada bicicleta, estado de la nube y botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra un issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-bosch-ebike-flow/issues).
