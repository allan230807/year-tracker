# Norte 2027

Panel personal en español para dar seguimiento a independencia económica, emprendimiento, universidad y formación. React, TypeScript, Motion, Recharts y Node.js 24. Los recursos visuales y las fuentes se sirven desde el propio proyecto.

## Usar en la nube

Abre el mismo dominio de producción en todos tus dispositivos y utiliza tu clave privada. En Safari puedes elegir Compartir → Añadir a pantalla de inicio. La cookie de sesión dura hasta 90 días. Puedes cerrar sesión en Más → Ajustes. Al volver a una pestaña se consultan las últimas modificaciones. Evita editar a la vez en varios dispositivos.

El despliegue de Vercel utiliza la función de `api/norte.mjs`, la configuración de `vercel.json` y un almacén privado de Vercel Blob. Solo se debe vincular el almacén al entorno de producción. Configura `BLOB_READ_WRITE_TOKEN` y `NORTE_ACCESS_HASH` en ese entorno. El segundo es el resumen SHA-256 hexadecimal de una clave aleatoria de 24 bytes codificada en base64url. Nunca lo expongas como variable de cliente. El servidor verifica la clave y la recibe en una cookie segura HttpOnly tras iniciar sesión. Para rotarla, cambia el valor del servidor y despliega de nuevo.

El límite de la aplicación en la nube es de 4 MiB para el estado completo con adjuntos, incluidos los datos de importación. Se conservan las 20 últimas versiones en un archivo comprimido con deduplicación de adjuntos. Hay control de concurrencia por versión y ETag. Exporta una copia de forma periódica desde Ajustes. [Consulta los límites del plan de Vercel Blob](https://vercel.com/docs/vercel-blob/usage-and-pricing).

## Abrir en tu Mac en modo local

La instalación local y la nube usan bases independientes. Para continuar desde el teléfono, abre el dominio de producción también en la Mac.

Haz doble clic en **Abrir Norte.command**. Se abre [Norte](http://127.0.0.1:4277). Si el servidor ya estaba iniciado, el acceso lo reutiliza. Si se abre una terminal con el servidor, mantenla abierta durante el uso. Para detenerlo, pulsa Control + C en esa terminal. Los registros se conservan al cerrar.

La primera instalación desde el código fuente requiere Node.js 24 o superior y acceso a npm. Desde la carpeta del proyecto ejecuta lo siguiente.

```sh
npm ci
npm run build
npm start
```

Para trabajar con recarga automática, deja el servidor encendido y ejecuta `npm run dev` en otra terminal. Usa una base de pruebas independiente con `NORTE_DIR="$PWD/private/pruebas" npm start`. El servidor de desarrollo utiliza el puerto 4277 para la API. `npm test` ejecuta pruebas unitarias y de persistencia con datos temporales.

## Uso diario

Antes del 1 de enero de 2027, Norte funciona en vista previa. Ningún cambio de la prueba se guarda, ni siquiera las tareas futuras. Al llegar la medianoche local, la app vuelve a cargar tus datos. Las sesiones previas al inicio no suman horas ni hacen crecer el jardín.

Toca la meta de la semana para escribir una frase o editarla. Cada semana mantiene su propia meta según el inicio de semana de Ajustes. Pulsa **Marcar como completada** en Hoy o vuelve a abrirla ahí mismo. Cambiar el texto de la meta la devuelve a pendiente. En Gráficos, el anillo muestra las metas completadas entre las definidas en las semanas que toca el período. Selecciona una semana para ver su meta y toca el detalle para abrirla en Hoy. Desliza la barra de energía para previsualizar los cambios en la agenda. Solo al soltar se aplican. Abre las tareas completadas para recuperarlas.

1. Escribe en la barra de Hoy y pulsa Enter o la flecha. La vista previa enseña lo interpretado. Por defecto se programan 30 minutos, sin hora, en el día seleccionado. Al escribir hoy o mañana se usa la fecha local real. El reconocimiento usa reglas en español y funciona sin servicios de IA.
2. Prueba `Leer libro mañana 3 pm`, `Enviar propuesta el viernes 14:30 45 min #prioridad` o `Clases de inglés pasado mañana 9 am !fijo`. Usa el calendario de la izquierda para editar, vincular una estrella, añadir un plazo o repetir semanalmente. Las repeticiones se guardan como actividades independientes. En Semana puedes moverlas con el ratón o editar la fecha. ⌘K o Ctrl+K enfoca la captura. El botón + de la cabecera permite buscar y crear registros.
3. Al despertar, ajusta la barra de energía una sola vez y suéltala. Queda como indicador hasta el día siguiente. Toca el lápiz para corregir el porcentaje. Si ya tenías dos mediciones, se usa la primera. El ajuste automático solo se aplica al registrar la energía de hoy por primera vez, desde Hoy o Bienestar. Entre 0 y 20 % se pasan los pendientes flexibles a mañana o pasado mañana. Entre 21 y 40 % se conserva una prioridad. Por encima de 40 % no hay movimientos. Se favorece la hora original y el día con menos minutos agendados. Si hay conflicto se buscan huecos cada 15 minutos. Los hábitos, tareas hechas, bloques fijos y límites de fecha se respetan. **Deshacer** revierte el último cambio durante 12 segundos o hasta el siguiente cambio. Puedes apagar la automatización en Más → Ajustes. Corregir el registro de bienestar no mueve la agenda.
4. Toca un vaso para llenarlo o vaciarlo. Pulsa Sueño para ver los siete últimos días y corregir un registro. Los hábitos completados desaparecen de Hoy. El historial permanece en Más → Hábitos.
5. En Gráficos, Dedicación suma sesiones reales de las cuatro estrellas. Inicia el cronómetro o escribe los minutos trabajados en Añadir tiempo. Los gráficos muestran horas. Ni los hábitos ni las reservas en la agenda añaden tiempo. El panel Gráficos permite elegir 7, 30 o 90 días. El deslizador de energía muestra las tareas que cambiarían de fecha mientras lo mueves y confirma al soltarlo.
6. Año abre en 2027. Usa las flechas para consultar otro año y pulsa un día para abrirlo. Los balances de 7, 30 y 90 días siempre terminan hoy. El mapa de resultados cuenta las submetas marcadas como logradas. El de actividad cuenta minutos y permite filtrar por estrella.

## Comparación y lecturas

En Gráficos, recorre la línea de tiempo con el dedo o las flechas para comparar el sueño de la noche anterior, la energía al despertar y las horas de ese día. Filtra por estrella para ver su dedicación. Un guion indica que falta el registro. Usa **Registrar 0 h** si descansaste. Las sesiones tienen prioridad sobre esa marca. La correlación de Pearson se muestra por pareja desde siete días con ambas medidas y variación en las dos. Describe una asociación, sin demostrar causa y efecto.

En **Más → Lecturas**, añade libros a Quiero leer, Leyendo o Leído. Actualiza la página para guardar tu avance diario. Con el total de páginas verás el porcentaje y la barra de progreso. Al alcanzar el final o pulsar **Ya lo leí**, el libro pasa a la torre. Toca un lomo para editarlo. El título del hábito Leer abre la biblioteca. Al avanzar de página se marca Leer si está programado para hoy. El gráfico de páginas suma el avance neto diario de cada libro. Al añadir un libro en curso o ya leído, su página inicial sirve de referencia y no se suma como lectura de hoy. Las correcciones que eliminan todo el avance del día retiran solo la marca automática.

## Móvil, calendario y jardín

En Hoy cambia de día con las flechas o deslizando sobre la fecha. Toca la fecha para abrir Agenda. Alterna entre Mes y Semana, desliza el calendario o pulsa el mes para elegir una fecha. Cada evaluación usa su ficha de Universidad. El indicador ámbar señala una fecha tentativa, el rojo una evaluación con fecha y el azul una actividad. En el iPhone, Estrellas y Mente también se encuentran en Más.

Toca el árbol de Hoy o abre Más → Mi jardín. En Hoy la especie cambia cada 40 segundos. En el jardín puedes deslizar el árbol, tocar la miniatura o usar las flechas. Ajusta las horas de cada árbol con el botón junto al objetivo. Se suman sesiones efectivas desde el 1 de enero de 2027 hasta el final del año. Uni usa solo tiempo de estudio. Formación suma crecimiento por cursos completados o acreditados, Emprendimiento por clientes activos o renovados e Independencia por meses con cobros. Los complementos cuentan hasta un 35 % del árbol y nunca se suman a las horas de trabajo. Cada bonsái tiene 13 etapas desde el brote hasta la plenitud. La primera transición se produce al alcanzar el 0,25 % del objetivo y la última al 100 %. Desliza el selector de etapas para ver las imágenes sin cambiar tus registros. Toca Mi árbol para volver a la etapa actual. En Hoy y en Mi jardín, las ramas se mecen y las hojas giran y caen con la brisa aunque no toques el árbol. La animación se pausa fuera de pantalla. Toca el bonsái del jardín para producir una ráfaga. Reducir movimiento desactiva el efecto. El jardín se calcula a partir de tus registros actuales, incluidas las correcciones o eliminaciones.

## Estrellas y espacios de trabajo

- **Independencia** reúne finanzas y candidaturas. Para lograr la meta hacen falta dos meses naturales consecutivos de 2027 con al menos US$1.000 brutos cada uno. Solo entran los estados Cobrado, Mensualidad y Renovación. Cambia el estado de una factura cuando se cobre para evitar duplicados.
- **Emprendimiento** reúne clientes, experimentos y pagos. Los pagos de la estrella también cuentan en el total de Independencia. La mensualidad acordada del cliente y la renovación efectivamente cobrada se muestran por separado.
- **Universidad** incluye materias editables, clases semanales, notas ponderadas, evaluaciones y recuerdos. Confirma las materias y rellena créditos y ponderaciones antes de interpretar el promedio. Una evaluación pendiente crea un bloque fijo. Las fechas tentativas se identifican en ámbar en la agenda y las evaluaciones sin fecha se pueden editar desde el calendario.
- **Formación** reúne cursos, credenciales, evidencias, horas y beneficios por verificar. Los enlaces apuntan al proveedor y la disponibilidad puede variar.
- **Mente** permite buscar y enlazar notas Markdown. **Más** incluye hábitos, bienestar, micrometas como inglés y Lynx, revisiones y preferencias. Año se abre desde el mapa o Gráficos. En Mente, Cuaderno agrupa diario, apuntes, mejoras y recuerdos. En Universidad, la preparación se calcula por pasos marcados y el GPA lineal divide entre cinco el promedio ponderado por créditos. Los datos de Notion corresponden a una importación puntual y privada.

## Datos y recuperación

La base local reside en `~/Library/Application Support/Norte2027/norte.sqlite`, fuera de Git. El servicio predeterminado solo escucha en la interfaz local y no exige contraseña. Cualquier usuario con acceso local a ese servicio podría consultar sus registros. El ajuste de ocultar importes solo afecta la presentación.

El servidor conserva las últimas 20 versiones y el cierre de hasta 60 días con cambios, según UTC. Usa **Más → Ajustes → Historial de copias** para restaurar una versión. En el mismo apartado puedes exportar e importar JSON. Guarda una exportación en un lugar privado fuera del Mac para cubrir fallos del disco. La base y los archivos exportados contienen datos y adjuntos sin cifrado propio. El límite por archivo es de 2 MB y por guardado completo es de 25 MiB, incluidos los adjuntos codificados.

Necesitas conexión al servidor para guardar. Espera a ver Guardado antes de cerrar. Si dos pestañas escriben sobre la misma versión, se rechaza la segunda escritura. Exporta esa copia antes de recargar y reconcilia los cambios manualmente. Evita editar en paralelo.

## Servidor propio opcional

El proceso sirve la interfaz compilada y la API. Configura las variables desde tu gestor de secretos y ejecuta `npm start`. El lanzador de Mac está reservado al uso local.

| Variable | Uso |
| --- | --- |
| `HOST` y `PORT` | Valores iniciales 127.0.0.1 y 4277. Mantén el proceso detrás de un proxy HTTPS. |
| `NORTE_PASSWORD` | Activa autenticación HTTP Basic de una sola cuenta con usuario `allan`. Para acceso remoto, establece una contraseña aleatoria larga incluso detrás de un proxy local. Es obligatoria con 16 caracteres o más al escuchar fuera de la interfaz local. |
| `NORTE_DIR` | Carpeta persistente de SQLite. En Linux configura una ruta privada con permisos de escritura. |
| `DATABASE_URL` | Opcional. Selecciona PostgreSQL en lugar de SQLite. La cuenta debe poder crear y usar la tabla `norte_versions`. |

Si el proxy se conecta a 127.0.0.1, debe enviar al proceso el encabezado Host del destino local. Restringe el acceso al puerto interno. La importación de JSON permite trasladar datos entre instalaciones. Verifica la restauración antes de retirar la instalación original. La integración con calendarios externos y la inscripción a cursos son manuales.
