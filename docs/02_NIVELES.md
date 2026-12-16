# 02 · Niveles

> **Estado: implementado (1 circuito, 6 vehículos, 3 modos)** · Responsable: @niveles · Fuente: `00_VISION.md`, `01_MECANICAS.md` · Actualizado: 2026-12-15
> Datos ajustables: `src/data/pista.json`, `categorias.json` y `modos.json`

## 1. Lista de niveles / mundos
| ID | Nombre | Objetivo | Mecánica nueva | Duración |
|---|---|---|---|---|
| Lamborghini | Huracán STO | Ganar las 3 vueltas del Circuito Apex | Base equilibrada: acelerar, girar, derrapar y nitro | ~1–2 min |
| Mustang | Mustang Dark Horse | Ganar con el deportivo de derrape largo | Nitro ×1,25 y derrapes amplios | ~1–2 min |
| Mercedes | AMG GT 63 | Ganar con el cupé de gran turismo | Equilibrio entre agarre (0,92) y punta (94 m/s) | ~1–2 min |
| F1 | Fórmula 1 | Ganar con el coche más rápido y de mayor agarre | Curvas a fondo: menos deslizamiento, más velocidad punta (102 m/s) | ~1–2 min |
| NASCAR | NASCAR | Ganar con el stock car de motor bruto | Derrapes largos: agarre 0,80 y giro 0,92; el nitro (×1,25) compensa | ~1–2 min |
| MotoGP | MotoGP | Ganar con la moto | Aceleración máxima (34 m/s²) e inclinación visible de 0,52 rad | ~1–2 min |

> Los seis "niveles" comparten el Circuito Apex (1 circuito, 3 vueltas, 6 pilotos) y cambian el vehículo y su física. El modo **Mixto** mezcla autos y MotoGP en la misma parrilla, y **Derrape** usa el circuito como arena de 90 s sin rivales.

## 2. Curva de dificultad
| Nivel | Dificultad (1–10) | Checkpoints | Tiempo estimado |
|---|---|---|---|
| Lamborghini | 4 | Línea de meta al completar cada una de las 3 vueltas | ~50–70 s |
| Mustang | 4 | Línea de meta por vuelta | ~50–70 s |
| Mercedes | 5 | Línea de meta por vuelta | ~50–70 s |
| MotoGP | 6 | Línea de meta por vuelta | ~50–70 s |
| F1 | 7 | Línea de meta por vuelta | ~45–65 s |
| NASCAR | 8 | Línea de meta por vuelta | ~55–75 s |
| Derrape (90 s) | 5 | Sin meta: cronómetro y multiplicador x1–x5 | 90 s |

_(Tiempos estimados de carrera, sin contar los 3 s de cuenta atrás; el piloto automático de pruebas rueda en ~17–20 s por vuelta y los tiempos reales dependen del jugador.)_

## 3. Layouts
Circuito Apex: curva polar cerrada `r(θ) = 160 + 44·sin(2θ) + 26·sin(3θ + 1,15)`; 180 muestras; longitud ≈ 1128,3 m; ancho 18 m; radio mínimo ≈ 26,9 m. Esquema orientativo:

```text
                 NORTE
              .-~~~~~~~~-.
           .-'   ______   '-.
         .'    .'      '.    '.
        /     /  .-~~-.  \     \
       |     |  |  /\  |  |     |
       |     |  |  ||  |  |     |   ← sentido de avance (θ creciente)
       |      \  \  \/ /  /      |
        \      '. '----' .'     /
   SALIDA→|=====[ META ]=====|          (puerta de meta en θ = 0)
          '.     ______     .'
            '-.__________.-'
                 SUR

Leyenda:
  =====  recta de meta con puerta luminosa y cartel APEX RUSH
  | |    bordes de pista (asfalto 18 m) + zona de escape de césped (9 m por lado)
  ~      muro blando invisible a 18 m del eje
  /\     3 lóbulos suaves (curvas de radio ≥ 27 m)
```

## 4. Ritmo
- **0–3 s:** cuenta atrás con coche inmovilizado; el motor ruge si se acelera.
- **Vuelta 1:** salida desde la 6.ª posición con 5 rivales por delante (filas separadas 7 m); tráfico inicial y banda elástica empujando al grupo.
- **Vueltas 2–3:** los rivales más lentos aflojan (banda hasta 0,94) y los más rápidos aprietan si el jugador se retrasa (hasta 1,07); el nitro acumulado por derrapes decide los adelantamientos.
- **Última vuelta:** aviso "¡ÚLTIMA VUELTA!" y mensaje de meta al cruzar la línea; la carrera termina aunque queden rivales en pista.

## 5. Puntos de interés
- **Puerta de meta:** pilar metálico con tiras de neón cian, cartel luminoso "APEX RUSH" y línea a cuadros.
- **Gradas:** azul (`#1d4ed8`) a la izquierda y roja (`#c02626`) a la derecha, con techo claro y franja de neón.
- **Skyline:** 46 edificios fusionados en una malla con ventanas encendidas cálidas y frías.
- **Vegetación:** pinos, copas redondas y rocas fusionadas en 4 mallas (120 árboles en móvil, 230 en escritorio).
- **Cielo:** domo con degradado de atardecer (azul profundo → naranja → violeta) y niebla cálida (`#f59a68`) al fondo.

## 6. Legibilidad
- Asfalto gris oscuro con textura procedural y bordillos rojo/blanco; la línea de meta a cuadros blancos y negros es visible de lejos.
- El muro blando no tiene geometría: el límite se comunica con la zona de césped, el aviso "¡VUELVE A LA PISTA!" y la pérdida de velocidad.
- Los rivales llevan colores saturados distintos (verde, rosa, violeta, azul, naranja) y números 7, 12, 33, 58, 91 para distinguirlos a distancia.
- En móvil el FOV se abre en vertical (1,02 rad vs 0,86) y el render se limita a ratio 1,5 para mantener legibilidad y rendimiento.

## 7. Datos en JSON
`src/data/pista.json`:
| Clave | Valor actual | Uso |
|---|---|---|
| `radioBase` | 160 | Radio medio del circuito (m) |
| `lobulos` | `[{44,2,0},{26,3,1.15}]` | Amplitud, frecuencia y fase de cada armónico |
| `muestras` | 180 | Resolución de la polilínea de la pista |
| `ancho` | 18 | Ancho del asfalto (m) |
| `vueltas` | 3 | Vueltas de la carrera |
| `rivales` | 5 | Número de rivales IA |
| `margenLateral` | 9 | Zona de césped antes del muro blando (m) |
| `separacionSalida` | 7 | Separación entre filas de la parrilla (m) |
| `escalaFondo` | 820 | Radio del cielo/entorno de fondo (m) |

Los parámetros de cada categoría están en `src/data/categorias.json` (ver `01_MECANICAS.md`).
