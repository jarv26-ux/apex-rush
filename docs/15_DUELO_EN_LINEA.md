# Apex Rush 0.6.0 beta
- Modos locales y duelo por código comparten pista, modelos, controles y lógica de conducción.
- En el garaje: elegir vehículo, seleccionar Multijugador y crear o ingresar a la sala por su código. Dos pilotos, tres vueltas, salida sincronizada. Durante el duelo, día/noche es común; el clima no se altera por jugador. Los autos remotos no tienen colisión con el jugador en línea: en beta se sincronizan posición, orientación, velocidad, vueltas y resultado.
- El servicio HTTPS guarda salas efímeras. No hay cuentas, ranking público, juego cruzado con 0.5.0 ni sistema antitrampas. La simulación se ejecuta en cada dispositivo.
- Worker ESM y migración D1 documentados en el paquete editable; no se distribuyen credenciales. npm ci y npm run validate comprueban el cliente.
- Probar en Chrome/Android con la pantalla horizontal y ambos teléfonos en el mismo enlace de la beta. Probar primero dirección y acelerador simultáneos, inicio en ambos, rival visible y meta.
