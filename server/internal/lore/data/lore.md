# Biblia del lore de Mazmorra Sombría

*(27-10-2026. Registro de lo que existe, no invención. Fuente del texto del jugador: `src/i18n/es.json`; las claves se citan en `código` y se pueden buscar tal cual. El resto se cita como `ruta:línea`. Grafo: `docs/lore/lore-graph.json`, visor: `docs/lore/lore-graph.html`, comprobación: `node tools/lore-graph-check.mjs`. Prácticas aplicadas en la auditoría: `docs/lore/buenas-practicas.md`.)*

## Cómo leer este documento

**Niveles de canon** (práctica 19 de `docs/lore/buenas-practicas.md`):

| Nivel | Qué es | Marca |
|---|---|---|
| **Núcleo** | La premisa que sostiene todo lo demás y que el juego dice en su apertura o en la Sima. Cambiarlo obliga a revisar todo. | [N] |
| **En el juego** | Texto o regla que el jugador puede ver hoy (está en `es.json` y se usa, o es una regla del código). | [J] |
| **Borrador** | Solo en documentos de diseño (`docs/*.md`, comentarios de código) o pendiente de decisión. No es canon. | [B] |

Cómo llega cada hecho al jugador: **se juega** (una regla que se nota jugando), **se lee** (texto en pantalla) o **solo diseño** (no llega al jugador).

**Regla de la casa** (`docs/sima-redesign.md:31`, `docs/gdd.md:421`): «lo mecánico sale de la semilla; lo narrativo sale de tu memoria». El mismo jefe para todos; lo que cambia es el nombre y el texto que ves según lo que has vivido.

---

## 1. Premisa del mundo

- [N] Hubo una edad en que «el sol no conocía la sombra» (`prologue.light.1`). Bajo la tierra algo despertó con hambre de luz, bebió del sol «hasta dejarlo hueco» (`prologue.hunger.1`, `prologue.dimming.1`), y llegó el **Eclipse Carmesí**: «Un anillo rojo sobre la nada. Desde entonces, no se ha movido.» (`prologue.eclipse.2`). Se lee (prólogo, `src/data/prologue.ts:42-61`).
- [N] Con el Eclipse se abrieron las **Mazmorras Sombrías**, «bocas de piedra que la víspera no estaban allí» (`prologue.dungeons.2`). «Los que volvieron ya no eran ellos. Solo su sombra.» (`prologue.shadows.2`). Por eso los enemigos son versiones sombrías (`docs/gdd.md:225`). Se lee y se juega.
- [N] Cada mazmorra tiene un **guardián** «atado a un juramento que ya nadie recuerda», y «más hondo que todas ellas, algo sigue devorando la luz» (`prologue.guardians.1`, `prologue.guardians.2`).
- [N] Una **voz** pregunta «…¿Me oyes? ¿Puedes oírme?» (`prologue.voice.1`) y abre el test de personalidad: «Estás a punto de despertar en un mundo que no es el tuyo.» (`quiz.intro.2`). El test termina en «¡Eres un {species}!» (`quiz.result.species`), siempre uno de los cuatro iniciales: Mimikyu, Zorua, Litwick o Cubone (`src/data/quiz.ts:18`). Es la premisa de Mundo Misterioso (humano que despierta como Pokémon).
- [N] **Por qué estamos aquí: los Caminantes de la Sima** (`lore.reborn.name`; decisión del dueño, `docs/sima-redesign.md:11`). Phantump lo explica la primera vez que te pierdes en la Sima: «Antes de despertar aquí erais gente. Una voz os preguntó si la oíais, y contestasteis.» (`sima.scene.lost.8`); «Despertasteis dentro de un Pokémon, con sus recuerdos y sus heridas. Y con una sombra que no os suelta.» (`sima.scene.lost.9`). Todo Pokémon jugable es una persona renacida (`docs/gdd.md:422`). Se lee.
- [N] **Por qué bajamos a la Sima**: a por los que no volvieron (`docs/sima-redesign.md:7`). «Todo lo que no volvió de las mazmorras acaba cayendo por aquí. Tú puedes volver. Por ahora.» (`dungeon.eclipse.lore.1`). En el pueblo te piden por favor que busques a alguien (las súplicas, `src/data/sima-plea.ts:22-30`). Se lee y se juega.

## 2. Cosmología y reglas del mundo

| Regla | Qué dice | Nivel | Cómo llega | Fuentes |
|---|---|---|---|---|
| El Eclipse no se mueve | Anillo rojo quieto; el mundo exterior está siempre al anochecer del eclipse | [N] | Se lee y se ve (cielo de todos los mapas) | `prologue.eclipse.2`; `docs/gdd.md:523` |
| La noche que no acaba | Desde el Eclipse el sol no ha vuelto a salir. El tiempo pasa igual: frío y menos frío, y los inviernos se cuentan por el hielo, no por la luz. La luna sigue saliendo; el sol no. «No se hizo de día» (Shinx) es literal; «La luna aún sale» (Cubone) es lo único de su madre que aún sube; «mañana» es una forma de hablar. El Refugio del Ocaso se llama así porque se quedó en el último anochecer | [N] (decisión del dueño del 27-10-2026; C6 resuelta) | Se lee | `story.shinx.1.fragment.1.text`; `story.cubone.1.before.1`; `sima.plea.hermit.1`; `docs/gdd.md:23`, `docs/gdd.md:523` |
| Las mazmorras devuelven sombras | Quien entra y vuelve ya no es él, solo su sombra; los enemigos son sombras | [N] | Se lee; se juega (enemigos) | `prologue.shadows.2`; `town.story.2`; `docs/gdd.md:225` |
| Cómo se vuelve uno sombra | Una sombra es lo que queda cuando tu sombra ya no te necesita. Normalmente pasa despacio: cada bajada se bebe un poco más de ti (el prólogo; la Caminante que volvió once veces). La noche del Eclipse pasó de golpe a los que estaban en la plaza (Senda de Mimikyu); por eso esa noche es la herida de todo el pueblo | [N] (decisión del dueño del 27-10-2026; C4 resuelta) | Se lee | `prologue.shadows.2`; `story.mimikyu.3.before.1`; `sima.plea.hermit.2`; `docs/gdd.md:422` |
| El lago helado | El Lago Negro es el lago de Piplup: la noche del Eclipse se heló entero, y el hielo es negro porque debajo ya no hay luz. El pescador pesca por un agujero que mantiene abierto junto al embarcadero (el «agua negra»). El lago desagua al mar, más allá: por ahí se fueron los demás, y el hielo dejó a Piplup aislado | [J] (decisión del dueño del 27-10-2026; C7 y C9 resueltas) | Se lee | `world.npc.keeper.1`; `world.npc.fisher.1`; `story.piplup.3.before.1`; `story.piplup.3.boss.6.title`; `docs/gdd.md:529` |
| Guardianes y juramentos | Cada mazmorra tiene un guardián atado a un juramento olvidado; al caer, el juramento se rompe y otro lo siente | [J] | Se lee (cinemáticas de guardián) | `prologue.guardians.1`; `guardian.aegislash.post.1`; `world.lore.crater.2` |
| Algo bebe la luz | Bajo la tierra (prólogo) o «más allá de vuestro cielo» (Nihilego); nunca se nombra | [N] | Se lee | `prologue.hunger.1`; `guardian.nihilego.post.2`; `guardian.dhelmise.post.2` |
| La Sima baja hacia el eclipse | No hacia el fondo de la tierra: «Allí abajo está el otro cielo»; la luz cae y nunca toca fondo | [J] | Se lee (Phantump) y se ve (Estrato V: el anillo debajo) | `sima.scene.lost.11`, `sima.scene.lost.12`; `sima.band.abyss.lore.2`; `docs/gdd.md:424` |
| Reencarnación | Gente que contestó a la voz despierta dentro de un Pokémon con sus recuerdos y heridas | [N] | Se lee | `quiz.intro.2`; `sima.scene.lost.8`, `sima.scene.lost.9` |
| La sombra propia | Todo Caminante tiene «una sombra que no os suelta». Mientras bajas, tira de ti hacia el fondo. Cuando te pierdes (Lucidez a 0) te sube, solo porque necesita un cuerpo vivo al que volver: no te salva, te guarda. En cada bajada se bebe un poco más de ti. «A los que bajan sin una, la Sima se los queda» | [N] (decisión del dueño del 27-10-2026; pasa a [J] cuando el texto se publique) | Se lee (punto de quiebre, súplicas, pantalla final) | `sima.scene.lost.9`, `sima.scene.lost.10`, `sima.scene.lost.13`; `sima.plea.oracle.2`; `screen.eclipse.text`; `docs/gdd.md:422` |
| El final del camino | Cada bajada la sombra se bebe un poco más de ti; hay Caminantes a los que su sombra ya no necesitó. La Caminante de Croagunk (once vueltas; a la duodécima solo subió su sombra, que sigue sentada en el borde) es ese final | [N] (pasa a [J] al publicar) | Se lee | `sima.scene.lost.13`; `sima.plea.hermit.1`, `sima.plea.hermit.2`, `sima.plea.hermit.3` |
| Lucidez | El reloj de la Sima: cuánto aguantas siendo tú. Empieza en 8:00, bajar suma (40 s, menos con la profundidad, mínimo 15 s), vencer un eco suma 60 s; a las 0:00 «te pierdes» | [J] | Se juega (HUD «LUCIDEZ») y se lee | `endless.entry.clock`; `endless.score.time`; `docs/gdd.md:387`, `docs/gdd.md:425` |
| Te pierdes, no mueres | A las 0:00 tu sombra te sube al borde del cráter porque aún le haces falta; es una marca, no una derrota | [J] | Se juega y se lee | `screen.eclipse.title`, `screen.eclipse.text`; `docs/sima-redesign.md:8` |
| Estratos como etapas de la caída | I Lo que conoces, II Lo que temes, III Lo que nombras, IV Lo que no es tuyo, V Lo que queda de ti | [J] | Se lee (tarjetas, cinemáticas) y se ve | `sima.stratum.*.subtitle`; `docs/gdd.md:426` |
| El Eco del Eclipse | «La parte de ti que el eclipse ya se ha bebido»: tu forma, hueca y roja, crece en cada encuentro. Es lo que tu sombra ya se ha bebido de ti; por eso hay que vencerlo | [J] (la lectura «lo que tu sombra se ha bebido» es [N], decisión del 27-10-2026; el juego dice «el eclipse») | Se juega (jefe de las plantas 10, 20...) y se lee | `sima.scene.own-shadow.3`; `sima.echo.line.1`; `docs/gdd.md:405-406` |
| La forma de la herida | Abajo solo se entra con la forma de la herida a la que acompañas: en una Senda la Sima te hace llevar la forma del vecino con el que bajas. Por eso una Senda solo se juega con su línea y el texto dice «baja contigo». Qué cuesta llevar la forma de otro es el misterio M13 | [N] (decisión del dueño del 27-10-2026) | Se juega (solo se entra con su línea) | `challenges.text`; `challenge.cubone.lore`; `docs/gdd.md:423` |
| Heraldos | Nombres que tu cabeza se inventa: «A lo que no se entiende, la cabeza le pone nombre» | [J] | Se juega (plantas 22, 32...) y se lee | `sima.scene.stratum-caves.1`; `sima.scene.first-name.2`; `docs/gdd.md:407-413` |
| Memoria | Lo que no conoces sale sin cara: Guardián sin rostro, Sombra de alguien, Una herida que no es tuya | [J] | Se lee (nombre, silueta) | `species.sima-faceless`, `species.sima-someone`, `species.sima-not-yours`; `src/app/sima-lore.ts:11-18` |
| Figuraciones | Con menos de 60 s de Lucidez, siluetas de alguien que no está en el borde de la vista; nunca dañan | [J] | Se ve (solo presentación) | `docs/gdd.md:433`; `menu.figurations` |
| La sombra es tuya, el eco es de la Sima | **Sombra** es lo que queda de alguien vivo: tu sombra es tuya mientras te necesita; una sombra enemiga es una que ya no necesitó a su dueño; la sombra de una Senda es la herida de un vecino hecha forma. **Eco** es lo que la Sima guarda de algo que bajó: los ecos de guardián son su recuerdo de los guardianes; tu Eco (Eco del Eclipse) es lo que la Sima guardó de ti, lo que tu sombra se bebió; el eco mercader es el recuerdo de alguien que bajó a comerciar | [N] (decisión del dueño del 27-10-2026; C11 resuelta) | Se lee (nombres en pantalla) | `sima.echo.of`; `endless.echo`; `sima.event.merchant`; `prologue.shadows.2`; `sima.scene.lost.9`; glosario |
| Hogueras y niebla | Antes de cada jefe, un muro de niebla; vencido el intermedio, una hoguera a la que volver | [J] | Se juega | `leave.fog.title`; `bonfire.lit`; `docs/gdd.md:59` |
| Evolución y despertar | Las hace Phantump con Esencias de los retos; Mimikyu no evoluciona: despierta | [J] | Se juega | `world.npc.oracle.evolve`; `evolve.awaken.row`; `docs/gdd.md:1024`, `docs/gdd.md:1033` |
| Las sombras no vuelan | Un jefe sombra con alas cambia Volador por Fantasma | [J] (regla) / se lee una vez | Se lee en Cubone I | `story.cubone.1.boss.6.post.1`; `docs/story-quests.md:52` |
| Arriba y abajo se tocan | El «otro cielo» de Nihilego y el «bajo la tierra» del prólogo son el mismo sitio visto desde los dos lados: el fondo de la Sima es el otro cielo, de donde vino Necrozma (respuesta de M5) | [N] (decisión del dueño del 27-10-2026; antes [B]); el juego solo dice «Allí abajo está el otro cielo» | Se lee a medias | `docs/sima-redesign.md:96`; `sima.scene.lost.12` |
| Necrozma delante del sol | El Eclipse Carmesí es Necrozma delante del sol, bebiéndoselo (la luna sigue saliendo: no es la luna lo que tapa el sol). Vino de otro cielo (el Ultraespacio). El anillo rojo es el borde del sol ardiendo alrededor de su cuerpo; rojo porque Necrozma, el Pokémon Prisma, se queda todos los colores menos el rojo. Por eso el eclipse «no se ha movido» (sigue comiendo), «cada noche parece más cerca» (se acerca), la luz derramada cae en gotas rojas que envenenan la ciénaga y algo rojo late al fondo del cráter al ritmo del eclipse. La Sima es la herida que abrió al atravesar el mundo; el cristal caído es un trozo suyo, y lo que empuja la puerta es él, aún con hambre. En una línea: **Necrozma se bebió la luz, la Sima es su herida, y las sombras son lo que esa herida deja en la gente** | [N] (decisión del dueño del 27-10-2026); no se nombra en el juego hasta el final | Solo diseño hasta el final; se lee de lado | `prologue.eclipse.2`; `world.lore.view.1`; `world.lore.view.3`; `dungeon.swamp.lore.1`; `world.npc.hermit.2`; `world.lore.crystal.2`, `world.lore.crystal.3`; `docs/gdd.md:231` |
| La voz es tu sombra | La voz («…¿Me oyes?») es tu propia sombra: te llamó cuando moriste como humano, porque una sombra sin cuerpo no puede bajar ni beber; contestaste («habéis contestado») y despertaste en un Pokémon. Los Caminantes no reencarnan por suerte: su sombra los trae de vuelta porque los necesita. Los nativos no tienen esa sombra porque nunca murieron y volvieron: a ellos no los llamó nadie | [N] (decisión del dueño del 27-10-2026; respuestas de M1 y M10); nunca se dice en el juego | Solo diseño | `prologue.voice.1`; `sima.scene.lost.4`; `sima.plea.storyteller.1`; `sima.scene.lost.9`, `sima.scene.lost.10` |
| Las cápsulas son presentaciones | Las cápsulas de Mimikyu no son Pokémon sino presentaciones. Mimikyu no puede pedirle a nadie que sea tu amigo, así que cada cápsula guarda algo de un vecino (la cuchara de Abra, una pluma, una escama); si te sale la de Abra, Abra acepta conocerte y te deja llevar su forma (la regla D-B para bajar con alguien). Es al azar porque Mimikyu no sabe quién querrá ser tu amigo: lo deja a la suerte para no preguntar y oír que no. Es parte de su herida de soledad | [N] (decisión del dueño del 27-10-2026; el texto llegará más adelante) | Se juega (el gacha); aún no se lee | `town.gacha.1`; `town.gacha.open`; `docs/gdd.md:423` |

## 3. Lugares

El mundo exterior es pequeño, se recorre andando, siempre al anochecer del eclipse y sin combate (`docs/gdd.md:523`).

- **Refugio del Ocaso** [J] (`world.map.refugio`): el pueblo de partida. Mimikyu (puesto de la suerte), Poochyena (tienda; «Desde el Eclipse Carmesí la fragua no prende sola», `town.shop.1`), Gastly (cuentacuentos, `town.story.1-4`), Smeargle (maestro de movimientos, `town.tutor.1`), Abra dormido en un rincón junto a la casa de piedra y Axew entrenando en la linde del noreste (vecinos de sus Sendas, sección 4), el tablón, el Pilar de las señales («Una llama fría arde en la piedra», `town.beacon.1`) y el **Santuario de los Juramentos** («Donde los guardianes vuelven a jurar», `shrine.subtitle`; «Cada guardián que cae deja aquí su juramento», `shrine.text`). `src/data/town.ts:223-226`, `src/data/world.ts:137-154`.
- **Camino de las Ruinas** [J] (`world.map.ruinas`): tumbas y columnas; la Estatua sin rostro («El que juró la espada no la soltará jamás», `world.lore.knight.1`, que cambia al caer el Rey, `world.lore.knight.2`); el poste («No bajes solo», tachado: «Volvió», `world.lore.sign.2`). Boca de la Cripta. `src/data/world.ts:167-210`.
- **Paso del Mirador** [J] (`world.map.mirador`): una grieta y un solo puente; el eclipse «cada noche parece un poco más cerca» (`world.lore.view.1`). Boca del Bosque Brumoso. `src/data/world.ts:216-264`.
- **Cráter del Eclipse** [J] (`world.map.crater`): ceniza bajo el eclipse; la boca de la Sima; la Estatua quemada, «con las manos quemadas, como si hubiera intentado sujetar el sol» (`world.lore.crater.1`); «La sima no tiene fondo. Solo más eclipse» (`world.lore.crater.3`). Aquí se hacen las súplicas y despiertas al perderte. En el borde norte, Shinx mira hacia abajo, por donde bajan los Caminantes. `src/data/world.ts:270-304`, `src/data/sima-plea.ts:41`.
- **Aldea del Lago Negro** [J] (`world.map.lago`): pescadores; «Esta aldea vivía de la luz del lago. Cuando el sol se apagó, el lago se heló entero, y el hielo es negro: debajo ya no queda luz.» (`world.npc.keeper.1`); es el lago de Piplup, y Cubone pesca por el agujero del embarcadero (`world.npc.fisher.1`; sección 2, «El lago helado»); «El lago ya no refleja el cielo. Refleja lo que hay debajo.» (`world.npc.fisher.2`). Cubone pesca, Piplup vigila a su lado el único agujero hasta el agua, Litwick guarda la llama, un niño callado (Zorua disfrazado) se sienta en la plaza, Phantump ve lo que vendrá; un ídolo de rana recibe ofrendas (`world.lore.idol.1-3`). La casa grande con todas las lámparas encendidas está «al final de la aldea» (`story.litwick.1.before.1`). Boca de las Cuevas Inundadas al final del embarcadero. `src/data/world.ts:311-385`.
- **Ciénaga del Cielo Roto** [J] (`world.map.cienaga`): donde cayó la primera gota de luz roja (`world.npc.hermit.2`); el Cristal caído que muestra «un cielo que no es este» (`world.lore.crystal.2`) y luego suena «como una puerta que alguien, desde el otro lado, empuja» (`world.lore.crystal.3`). Croagunk, el ermitaño. Boca del Pantano. `src/data/world.ts:394-451`.
- **Aldea del Último Invierno** [J] (`world.map.invierno`): bajo una nevada que no cesa; casas cerradas con la mesa puesta y nadie dentro (`world.lore.beds.1`). La noche del Eclipse «los mayores dijeron: "Descansamos un momento y seguimos"» (`world.npc.waker.2`). Un Snorunt que hace ruido para que nadie se siente, Klefki con la llave de todas las casas y Lunatone, que esa noche miraba abajo y vio pelear a los guardianes «cuando aún estaban despiertos del todo» (`world.npc.moon.1`). Boca del Osario.
- **Las mazmorras principales** [J] (`src/data/dungeon-lore.ts:18-53`):
  - *Cripta del Rey de las Espadas*, «Donde el acero aún espera órdenes»: el Rey guarda una puerta sellada; «Nadie sabe si protege al mundo de lo que hay detrás, o a lo que hay detrás del mundo.» (`dungeon.crypt.lore.2`). Jefes: Sableye (intermedio) y Aegislash.
  - *Bosque Brumoso*, «Donde la niebla es el aliento de los perdidos»: «Quien se pierde en la niebla no vuelve: echa raíces, y escucha.» (`dungeon.forest.lore.1`). Jefes: Trevenant y Decidueye.
  - *Cuevas Inundadas*, «Donde la campana ahogada aún llama a los suyos»: un santuario hundido bajo el Lago Negro, su campana suena en cada eclipse (`dungeon.caves.lore.1`). Jefes: Lanturn y Dhelmise.
  - *Pantano Tóxico*, «Donde la luz del eclipse goteó de otro cielo»: «Aquí cayó la primera gota de la luz roja. El agua la bebió, y se volvió veneno.» (`dungeon.swamp.lore.1`). Jefes: Salazzle y Nihilego. Primer aviso claro de que el eclipse vino de fuera (`docs/gdd.md:437`).
  - *Osario Helado*, «Donde la noche del Eclipse sorprendió a los que dormían»: «Quienes corrieron se salvaron; quienes se sentaron, ahí siguen.» (`dungeon.ossuary.lore.1`). Jefas: Mightyena, la hermana de Poochyena, y Froslass.
- **Sima del Eclipse** [J] (`dungeon.eclipse.name`, «Donde la luz cae y nunca toca fondo»): sin fondo, abierta desde el principio. Cinco estratos de diez plantas (`src/data/sima.ts`): *Lo que conoces*, *Lo que temes*, *Lo que nombras*, *Lo que no es tuyo* y *Lo que queda de ti* (`sima.stratum.*.subtitle`). Los cuatro primeros toman cada uno un bioma, sin repetir, de los cinco que hay (lo decide la semilla de la partida):
  - Ecos de la Cripta: «Algo baja contigo. No hace ruido. Solo te imita.» (`sima.band.crypt.lore.2`).
  - Raíces del Bosque Hundido: «Aquí empieza a parecerte que algo te mira.» (`sima.band.forest.lore.2`).
  - La Campana Ahogada: «La campana del pecio suena bajo tus pies. O sobre tu cabeza.» (`sima.band.caves.lore.2`).
  - El Cielo Envenenado: «Ya no ves tus miedos. Ves los de los que bajaron antes.» (`sima.band.swamp.lore.2`).
  - La Nieve que no Cae: «Los que duermen en el hielo respiran a la vez que tú.» (`sima.band.ossuary.lore.2`).
  - El quinto (41+) es siempre El Abismo bajo el Anillo: islas sobre la nada; «A lo lejos se recortan las torres de un reino que se hundió entero.» (`sima.band.abyss.lore.3`); «Lo único que te sostiene es tu nombre. No lo sueltes.» (`sima.band.abyss.lore.5`).
- **Lugares de las Sendas** [J], que no están en el mapa del mundo: la plaza de antes del Eclipse con su columpio (Mimikyu II), la torre sin techo «más allá de la cripta» (`story.cubone.3.before.1`), la casa grande (Litwick II), la fuente de la aldea (`story.zorua.1.before.1`; el mapa no tiene fuente: el residente Zorua se sienta en las piedras de la plaza), la niebla blanca «más allá del pantano» (`story.zorua.3.before.1`), el lago helado de Piplup (el Lago Negro, C7), la manada al borde de la tormenta (Shinx II), la barranca y su árbol viejo de marcas (Axew).
- **Tierras sin nombre** [J]: «Más allá del lago hay tierras que aún no tienen nombre. Algún día el camino seguirá.» (`world.npc.oracle.2`).

## 4. Personajes y facciones

### Los del pueblo

| Personaje | Papel | Lo que sabemos | Fuentes |
|---|---|---|---|
| **Phantump**, la vidente del Lago | Evoluciona y despierta Pokémon; cierra las Sendas con una línea; explica qué son los Caminantes | «Las almas viejas sabemos esperar.» Te espera en el borde: «Y si te pierdes, te espero aquí, en el borde.» | `world.npc.oracle.evolve`; `sima.plea.oracle.3`; `sima.scene.lost.7-14`; `travel.at` |
| **Gastly**, cuentacuentos (Refugio) | Cuenta el prólogo; reconoce a los Caminantes «en los ojos» | Busca una manada de zorros que cruzó la niebla del bosque y no salió | `town.story.1-4`; `sima.plea.storyteller.1-5` |
| **Cubone**, pescador (Lago) | Pesca sin cebo. Es el Cubone de la Senda del Hueso (D-B) | Su madre bajó a las cuevas a por luz la noche del Eclipse; volvió su hueso | `world.npc.fisher.1-2`; `sima.plea.fisher.1-3` |
| **Litwick**, «Guardiana de la llama» (Lago) | Guía a los perdidos hasta la orilla. Es la Litwick de la Senda de la Llama (D-B); femenina (C5, resuelta) | Busca al niño que llevó de la mano, que ya de viejo bajó a buscar calor; mantiene la casa grande encendida | `world.npc.keeper.1-4`; `sima.plea.keeper.1-3` |
| **Poochyena**, tienda (Refugio) | Fragua y mejoras | Su hermana mayor, una Mightyena con una muesca en la oreja, dejó de volver | `town.shop.1`; `sima.plea.shop.1-3` |
| **Mimikyu**, puesto de la suerte (Refugio) | El gacha («Cada cápsula trae a alguien nuevo, y yo quiero muchos amigos»). Es el Mimikyu de la Senda del Disfraz (D-B). Sus cápsulas son presentaciones: cada una guarda algo de un vecino que acepta conocerte y dejarte llevar su forma; al azar para no tener que preguntar y oír que no (sección 2; parte de su herida de soledad) | Busca a alguien que empujaba el columpio de la plaza aunque nadie se subiera | `town.gacha.1`; `sima.plea.gacha.1-2` |
| **Abra**, «Bajo la manta» (Refugio) | Duerme en un rincón, junto a la casa de piedra; casi nunca contesta. Es el Abra de la Senda del Sueño | En sueños dice que la manta no es suya, que se la dejaron en la puerta | `town.resident.abra.1-2`; `story.abra.3.fragment.1.text`; `src/data/world.ts:152` |
| **Axew**, «Aprendiz» (Refugio) | Entrena solo junto a un árbol de marcas bajas, en la linde del noreste. Es el Axew de la Senda del Colmillo | «Los mayores se fueron, así que me hago fuerte yo» | `town.resident.axew.1-2`; `src/data/world.ts:153` |
| **Zorua**, «Niño callado» (Lago) | Un Pokémon pequeño y callado (Shroomish) en la plaza de la aldea; es Zorua disfrazado, y se ve como Zoroark al cerrar su Senda. El disfraz es su herida contada sin palabras | «No soy nadie. De verdad. Sigue andando.» | `town.resident.zorua.2`; `town.name.child`; `story.zorua.1.before.1`; `src/data/world.ts:366` |
| **Piplup**, «Del lago» (Lago) | En el embarcadero, junto al pescador y al único agujero hasta el agua; rechaza lo que le ofrecen. Es el Piplup de la Senda del Lago Helado | «Este agujero es el único que queda hasta el agua. Lo vigilo porque quiero.» | `town.resident.piplup.1-2`; `src/data/world.ts:352` |
| **Shinx**, «Vigía del borde» (Cráter) | En el borde norte, mira hacia abajo, por donde bajan los Caminantes. Es el Shinx de la Senda de la Tormenta | «Alguien tiene que acordarse de por dónde se fue cada uno.» | `town.resident.shinx.1-2`; `src/data/world.ts:301` |
| **Croagunk**, ermitaño de la ciénaga | Avisa del agua negra | Vio a una Caminante volver once veces; la duodécima solo subió su sombra | `world.npc.hermit.1-3`; `sima.plea.hermit.1-3` |
| **Smeargle**, maestro de movimientos | Tutor | «Cada Pokémon guarda en su sangre los movimientos de su tierra.» | `town.tutor.1` |

### Guardianes (atados a juramentos)

| Guardián | Título | Lo que dice | Fuentes |
|---|---|---|---|
| **Aegislash** | El Rey de las Espadas | «Soy el primero de los que guardan.» / «esta no era la única puerta» | `guardian.aegislash.*` |
| **Decidueye** | El Arquero de la Niebla | «Velo esta puerta desde que el sol se apagó.» / «Bajo las raíces algo sigue bebiendo la luz.» | `guardian.decidueye.*` |
| **Dhelmise** | El Ancla de los Juramentos Hundidos | «Juré guardar a los que se hundieron conmigo.» / «La campana sonaba para avisaros.» | `guardian.dhelmise.*` |
| **Nihilego** | «La que cayó por la grieta del cielo» | «Vengo de un cielo sin sol. Allí la luz se quebró, y su hambre os alcanzó.» / «Al otro lado aún quedan muchos, mirando por la grieta.» | `guardian.nihilego.*` |
| **Froslass** | «La que arropa a los dormidos» | «Los vas a despertar. Llevan mucho sin tener miedo.» / «Yo no apagué el sol. Solo recogí a quienes dejó fuera. Quien lo tiene no duerme nunca.» | `guardian.ossuary-froslass.*` |

Los cinco tienen cinemática antes y después (`src/data/guardian-cinematics.ts:60-66`). Los **jefes intermedios** (Sableye «el ladrón de gemas», Trevenant, Lanturn «el farol del abismo», Salazzle «la reina de la ponzoña») tienen título en el GDD y nombres de carta, pero no texto de lore propio en `es.json` (`docs/gdd.md:254`, `docs/gdd.md:356`, `docs/gdd.md:451`). **Mightyena**, «La Hermana que Guarda la Puerta», jefa intermedia del Osario, es la hermana de Poochyena (`sima.plea.shop.1`): el primer nombre de las súplicas que vuelve (`reunion.shop.8`). Trevenant reaparece en Axew II como el que salvó a Axew (`story.axew.2.after.2`). **Necrozma** es el jefe final previsto, nunca nombrado ni mostrado [B] (`docs/gdd.md:231`).

### Lo que hay en la Sima

| Figura | Qué es | Fuentes |
|---|---|---|
| **Tu sombra / Eco del Eclipse** | Tu forma en negro y rojo, «La sombra que bajó contigo»; la parte de ti que el eclipse se ha bebido; crece en cada encuentro | `sima.echo.subtitle`; `sima.scene.own-shadow.1-4`; `docs/gdd.md:405-406` |
| **Ecos de guardián / Guardián sin rostro** | Lo que sabes de los guardianes; sin cara si no lo has vencido: «Tu cabeza no tiene con qué darle cara» | `endless.echo`; `endless.echo.faceless`; `docs/gdd.md:427` |
| **Heraldos del Eclipse** | Jefes generados con nombres que nadie ha dicho nunca («Vaelorion, la Viuda de los Relojes Perdidos») | `species.sima-herald`; `sima.scene.first-name.1-2`; `src/data/herald-words.ts:1-30` |
| **Sombra extraviada / Sombra de alguien** | La sombra de una Senda: «No es quien era. Es lo que el eclipse se quedó.» Optativa | `sima.scene.someone.1-3`; `sima.stray.log.known`; `docs/gdd.md:429` |
| **Herida ajena / Una herida que no es tuya** | La herida de una Senda en las plantas 35, 55, 75... «La herida de {line}. {line} la cerró. Esta se quedó abajo.» | `sima.wound.log.known`; `sima.wound.log.nameless`; `docs/gdd.md:428` |
| **Sabueso del Eclipse** | Perseguidor imbatible; solo se huye | `sima.log.hunter.loosed`; `docs/gdd.md:403` |
| **Eco mercader** | «El eco te ve marchar sin decir nada.» | `sima.merchant.leaveText` |
| **Altar del Eclipse** | Pactos: «El eclipse da y el eclipse quita.» | `sima.log.shrine.accepted` |

### Las ocho líneas jugables (herida de cada una)

Iniciales (test de personalidad): Mimikyu, Zorua, Litwick, Cubone (`src/data/quiz.ts:18`). Del gacha: Abra, Piplup, Shinx, Axew (`docs/gdd.md:1039-1042`).

**De quién es cada Senda** (decisión del dueño del 27-10-2026, D-B): las Sendas son heridas de otros, casi siempre de los vecinos, no el pasado del propio Caminante. Desde el 27-10-2026 las ocho tienen vecino en el mundo (`src/data/world.ts`, `src/data/town.ts:224`). Antes de su Senda dice unas líneas; al cerrar el capítulo I te reconoce y dice otras (`src/town/residents.ts`, que lee el `story` de la partida, el mismo que la galería; en el pueblo a solas y en el de la sala). Zorua no se quita el disfraz hasta cerrar el III.

| Línea | Vecino | Dónde | Antes de su Senda | Al reconocerte (capítulo I cerrado) |
|---|---|---|---|---|
| Mimikyu | El del puesto de la suerte | Refugio, el puesto | `town.gacha.1` | `town.gacha.after.1` («Tú te das la vuelta sin que te lo pida») |
| Cubone | El pescador | Lago, embarcadero, al pie de la escalera de las Cuevas | `world.npc.fisher.1-2` | `world.npc.fisher.after.1` («mejor que seamos dos mirando») |
| Litwick | La guardiana de la llama | Lago, junto al camino | `world.npc.keeper.1-4` | `world.npc.keeper.after.1` («Quédate a un paso, como aquella noche») |
| Zorua | Un niño callado (Shroomish; Zoroark al cerrar el III) | Lago, piedras de la plaza | `town.resident.zorua.1-2` | `town.resident.zorua.after.1`; al cerrar el III, `town.resident.zorua.revealed.1` («Soy yo. Solo yo») |
| Abra | Bajo la manta | Refugio, rincón junto a la casa de piedra | `town.resident.abra.1-2` (ronquidos) | `town.resident.abra.after.1-2` («No me voy a ir») |
| Piplup | Del lago | Lago, embarcadero, junto a Cubone | `town.resident.piplup.1-2` | `town.resident.piplup.after.1` («De tu mano no la cojo. Es distinto») |
| Shinx | Vigía del borde | Cráter, borde norte | `town.resident.shinx.1-2` | `town.resident.shinx.after.1` («Así sé que se puede») |
| Axew | Aprendiz | Refugio, linde del noreste | `town.resident.axew.1-2` | `town.resident.axew.after.1-2` («Ya me has visto el colmillo») |

| Línea | Herida (trauma) | Mentira que se cuenta | Jefe final (su herida hecha carne) |
|---|---|---|---|
| Mimikyu | Lo vieron debajo del trapo y el que miró enfermó | «Si me ven, me dejarán de querer» | Mimikyu Sin Disfraz |
| Cubone | Su madre bajó a por luz; volvió su cráneo | Llorar dentro del hueso para que no se oiga | Marowak Sin Lágrimas |
| Litwick | Guió a un niño a casa comiéndose un poco de su vida | «¿Y si soy un trocito de lo que se come la luz?» | Chandelure de Llamas Ajenas |
| Zorua | Por miedo se hizo niño; su manada pasó sin reconocerlo | «Si los llamo con mi voz y no vienen, ya no podré pensar que no me oyeron» | Zoroark de Niebla Blanca |
| Abra | Soñó el Eclipse una semana antes y huyó sin avisar | Dormir para no verlo | Alakazam Desvelado |
| Piplup | Cayó por el hielo; lo sacó la vieja Empoleon y nunca le dio las gracias; ella no volvió | «No necesito ayuda» | Empoleon de Hielo Negro |
| Shinx | Asustó a su madre con su trueno; ella se fue a buscar a los perdidos y no volvió | Tragarse los truenos | Luxray Sin Párpados |
| Axew | Siguió a los mayores, cayó, se melló el colmillo; ellos no volvieron | Medirse con ellos | Haxorus de Colmillos Rotos |

(La columna «Mentira» es una lectura de esta biblia sobre líneas del juego, no un texto del juego; las citas están en la sección 5.)

## 5. Las ocho Sendas

Estructura común [J] (`docs/story-quests.md:18-67`): tres capítulos (I Normal, II Difícil, III Pesadilla), siete plantas, dos jefes intermedios (casi siempre **sombras**) y **la herida**, el propio Pokémon enorme y corrompido. Cinemática antes y después, voz interior, dos fragmentos de memoria, una línea de vínculo por capítulo y la línea de Phantump al cerrar el III, que lleva a la evolución final o al despertar. Cada capítulo recorre el camino de otra mazmorra (`src/data/story/*.ts`, `*_ROADS`). En todas, «tú» acompañas al Pokémon («Baja contigo...», `challenge.*.lore`) llevando su forma: la Sima solo deja entrar con la forma de la herida a la que acompañas (C1, resuelta; sección 2, «La forma de la herida»). Al cerrar un capítulo, el vecino te reconoce: la línea de vínculo es suya.

### Mimikyu, La Senda del Disfraz («Lo que hay debajo»)

Fuentes: `docs/story-quests.md:77-91`, `story.mimikyu.*` (`src/i18n/es.json:2331-2412`), `src/data/story/mimikyu.ts`.

- **Antes**: se cosió el trapo para ir a la plaza; «Una tarde sopló el viento. El trapo se levantó un instante. Uno de los pequeños miró debajo.» (`story.mimikyu.2.before.3`). «Cuando llegó el Eclipse, los de la plaza se volvieron sombra. Mimikyu no. Él ya lo era.» (`story.mimikyu.3.before.1`).
- **I. El trapo** (camino de la Cripta): baja «por los materiales», lo dice dos veces. Jefes: Ditto, *El que no tiene cara* («a un charco no lo abraza nadie»), y Noctowl, *El sabio que no parpadea*. Herida: *Lo que no quiere ser visto*. Final: cose el cuello ante un espejo roto; «Te has dado la vuelta antes de que te lo pidiera.»
- **II. La plaza** (Bosque): Jigglypuff, *La canción que nadie esperó*; Pikachu, *El que todos abrazan*. Herida: *El viento que levanta el trapo*. Final: «El pequeño no enfermó por lo que vio. Enfermó de miedo.» (`story.mimikyu.2.after.2`); te ata una cinta roja.
- **III. Lo que hay debajo** (Cuevas): Polteageist, *La grieta que no se enseña*; Hatterene, *La que no soporta lo que sientes*. Herida: **Mimikyu Sin Disfraz**, un brazo negro que «se acuerda de cada nombre de la lista»; última palabra «Ya Me Has Visto». Resolución: lo abraza; el disfraz cae y no lo recoge; «Lo que viste no se cuenta. Se guarda» (`story.mimikyu.3.after.2`). Despierta (no evoluciona).
- Phantump: «Ese trapo ya no esconde nada. Lo lleva porque quiere. Eso es despertar, y no lo he hecho yo.» (`story.mimikyu.phantump`).

### Cubone, La Senda del Hueso («Lo que queda de una madre»)

Fuentes: `docs/story-quests.md:93-101`, `story.cubone.*` (`src/i18n/es.json:2582-2664`), `src/data/story/cubone.ts:6-19`.

- **Antes**: «Cuando llegó el Eclipse, la madre de Cubone bajó a las cuevas a buscar luz para el lago.» Volvió su cráneo, en brazos de otros (`story.cubone.2.before.1-2`). Llora dentro del cráneo y suena a canción.
- **I. El casco** (Pantano): Haunter, *El que se ríe del llanto*; Mandibuzz, *La que oye llorar*. Herida: *El que dejó de llorar*. Final: «No pesco para comer. Pesco porque si alguien sube del fondo, quiero estar aquí.»
- **II. La que volvió** (Cuevas): Dusclops, *El que se lleva a los muertos dentro*; Kangaskhan, *La madre del bolsillo vacío*. Herida: *La sombra con su forma*. Final: «No era ella. Era lo que Cubone guardaba de ella, crecido en la oscuridad.» La nana le sale entera.
- **III. Lo que se lleva puesto** (Cripta, la torre sin techo): Bisharp, *El que guarda la escalera*; Dusknoir, *El que guía a los muertos* («¿Vienes a irte, pequeño, o a despedir?»). Herida: **Marowak Sin Lágrimas**, última palabra «Luna Llena». Resolución: no lo golpea, lo abraza; llora fuera del hueso; evoluciona a Marowak.
- Phantump: «El hueso ya no esconde lágrimas. Lleva un nombre, y un nombre pesa menos que una ausencia.» (`story.cubone.phantump`).

### Litwick, La Senda de la Llama («Una llama por cada alma»)

Litwick es femenina en todo el juego (C5): es la guardiana de la llama de la aldea.

Fuentes: `docs/story-quests.md:103-111`, `story.litwick.*` (`src/i18n/es.json:2761-2842`), `src/data/story/litwick.ts:6-20`.

- **Antes**: llevó a un niño perdido en las cuevas hasta su casa, «Por el camino comió un poco»; el niño llegó con frío y el frío no se le fue nunca (`story.litwick.2.before.3`). Desde entonces enciende todas las lámparas de la casa grande.
- **I. La vela que guía** (Cuevas): Drifblim, *El que se lleva a los niños de la mano*; Lanturn, *La otra luz*. Herida: *Las llamas que no son suyas*. Final: «Cuando estás triste, tengo hambre.»
- **II. Lo que cuesta una luz** (Cripta, la casa grande): Banette, *El juguete que nadie recogió*; Mismagius, *La que canta en el pasillo*. Herida: *La lámpara de la casa grande*, con una llama con cara de niño que Litwick devuelve. Final: todas las lámparas se apagan; «El niño se hizo mayor. Siempre tenía frío. Vivió mucho, me lo contaron. Yo nunca fui a verle.»
- **III. Arder sin quemar** (Pantano): Muk, *El que se come lo que toca*; Nihilego, *Lo que bebe la luz* («Es como yo. Pero sin nadie a quien guiar. Solo hambre.»). Herida: **Chandelure de Llamas Ajenas**, última palabra «Apágame». Resolución: «Hoy no comemos. Ninguno de los dos.»; arde de su propia cera y evoluciona a Chandelure.
- Phantump: «Ahora alumbra sin cobrar.» (`story.litwick.phantump`).

### Zorua, La Senda del Reflejo («Nada es lo que parece»)

Fuentes: `docs/story-quests.md:113-121`, `story.zorua.*` (`src/i18n/es.json:2917-2998`), `src/data/story/zorua.ts:6-20`.

- **Antes**: «La noche del Eclipse, la manada de Zorua cruzó el Bosque Brumoso por un camino que solo veían los suyos. Zorua se asustó y se hizo niño [...]. La manada pasó a su lado y no lo reconoció.» (`story.zorua.2.before.1-2`).
- **I. La forma prestada** (Cuevas): Kecleon, *El que también cambia de color*; Gengar, *La sombra que te copia* («Copiar es lo de todos los que están solos»). Herida: *La forma que se quedó*.
- **II. El bosque que no contesta** (Bosque): Mightyena, *El que guía la manada*; Decidueye, *El que vio pasar la manada* («Iba uno pequeño con forma de niño, a su lado. Nadie lo miró. Yo sí. Lo siento.»). Herida: *El rencor de los que se quedan*. Final: «Fue el miedo. No fueron ellos.»
- **III. Sin máscara** (Pantano, la niebla blanca): Houndoom, *El cazador de la niebla*; Spiritomb, *Ciento ocho rencores*. Herida: **Zoroark de Niebla Blanca**, última palabra «Soy Solo Yo». Resolución: «Ya sé que tú eres yo. Ven. Vamos a casa»; evoluciona a Zoroark.
- Phantump: «Se ha quedado con lo único que nunca le quitaron: él mismo.» (`story.zorua.phantump`).

### Abra, La Senda del Sueño («Duerme, y el mundo se mueve»)

Fuentes: `docs/story-quests.md:125-133`, `story.abra.*` (`src/i18n/es.json:1527-1609`), `src/data/story/abra.ts:6-19`.

- **Antes**: «Una semana antes del Eclipse lo soñó: un anillo rojo bebiéndose el sol, y la plaza en silencio.» No avisó; se teletransportó lejos (`story.abra.2.after.1-2`). Al evolucionar soñó que era un niño que doblaba cucharas (`story.abra.2.before.1`), un eco de la premisa de los Caminantes.
- **I. Dormir** (Cuevas): Munna, *La que come sueños bonitos*; Drowzee, *El que come las pesadillas*. Herida: *El que no puede dormir*.
- **II. Huir** (Cripta): Mr. Mime, *El de las paredes que no se ven*; Hypno, *El péndulo y el niño* («Conocí a un niño que doblaba cucharas»). Herida: *El que lo vio venir*. Final: «Volví cuando ya no quedaba nadie a quien avisar. Por eso duermo.»
- **III. Quedarse** (Pantano): Musharna, *El sueño que no acaba*; Nihilego, *Lo que cayó del sueño*. Herida: **Alakazam Desvelado**, última palabra «Te Vi Llegar». Resolución: la cuchara se rompe; evoluciona a Alakazam y se queda.
- Phantump: «Vio lo que venía y esta vez se quedó.» (`story.abra.phantump`).

### Piplup, La Senda del Lago Helado («Bajo el hielo, un brillo»)

Fuentes: `docs/story-quests.md:135-143`, `story.piplup.*` (`src/i18n/es.json:1711-1793`), `src/data/story/piplup.ts:6-19`.

- **Antes**: quiso cruzar el lago helado solo; cayó; la vieja Empoleon lo sacó y le dejó una baya que nunca se comió (`story.piplup.2.after.1-3`). «Cuando llegó el Eclipse, el lago se heló negro. La vieja Empoleon bajó a buscar el reflejo del cielo. No subió.» (`story.piplup.3.before.1`).
- **I. No necesito ayuda** (Cripta): Glalie, *La cara que no llora*; Weavile, *La que roba lo que brilla*. Herida: *El que no deja que lo toquen*.
- **II. El hielo fino** (Cuevas): Mamoswine, *El peso sobre el hielo*; Lanturn, *El brillo que llamaba*. Herida: *El orgullo que no se deja salvar*. Final: «Tuve miedo. Ya. Lo he dicho. No lo repitas.»
- **III. Pedir la mano** (Bosque): Froslass, *La que guarda a los ahogados*; Lapras, *El mar que lleva a los demás*. Herida: **Empoleon de Hielo Negro**, última palabra «Ayúdame». Resolución: «La mano. Dame la mano. Por favor.»; sale Empoleon.
- Phantump: «El que pide ayuda a tiempo es el que llega a rey.» (`story.piplup.phantump`).

### Shinx, La Senda de la Tormenta («Cada trueno, un paso»)

Fuentes: `docs/story-quests.md:145-153`, `story.shinx.*` (`src/i18n/es.json:1884-1965`), `src/data/story/shinx.ts`.

- **Antes**: nació la noche del Eclipse, en mitad de una tormenta; «Desde entonces no ha visto el día.» (`story.shinx.1.before.2`). Una noche asustó a su madre con un trueno (`story.shinx.2.before.2-3`). «Tras el Eclipse, su madre salió a buscarlos a todos, con los ojos abiertos día y noche. No volvió a cerrarlos. No volvió.» (`story.shinx.3.before.2`).
- **I. Chispa** (Pantano): Ampharos, *La luz del faro*; Manectric, *El que se ríe de las chispas*. Herida: *Los ojos que no se cierran*.
- **II. El trueno que asustó** (Cuevas): Absol, *El que avisa y al que culpan*; Electivire, *El trueno que asusta*. Herida: *El que lo ve todo*. Final: «Mi luz también asusta. Eso no la hace mala.»
- **III. Ver en la oscuridad** (Cripta): Umbreon, *La luz sin sol*; Nihilego, *La noche del nacimiento* («La noche que cayó esto, nací yo. Mamá me tapó los ojos.»). Herida: **Luxray Sin Párpados**, última palabra «Ciérralos Tú». Resolución: cierra los ojos porque quiere; evoluciona a Luxray.
- Phantump: «No necesita sol. Ve igual. Y lo más difícil: sabe cuándo no mirar.» (`story.shinx.phantump`).

### Axew, La Senda del Colmillo («Un colmillo se gana mordiendo»)

Fuentes: `docs/story-quests.md:155-163`, `story.axew.*` (`src/i18n/es.json:2056-2137`), `src/data/story/axew.ts`.

- **Antes**: «La noche del Eclipse, los mayores bajaron por la barranca a luchar contra lo que se bebía el sol.» Axew los siguió, cayó y se melló el colmillo; despertó arriba, solo (`story.axew.2.before.1-4`).
- **I. El colmillo mellado** (Bosque): Druddigon, *El matón de la barranca*; Bisharp, *El señor de las cuchillas* («Vuelve a casa, pequeño.» / «¡Eso dijeron ellos!»). Herida: *El que no fue lo bastante grande*.
- **II. La barranca** (Cuevas): Trevenant, *Las raíces que no soltaron*; Garchomp, *El tiburón de la barranca*. Herida: *La rabia de no llegar*. Final: «Trevenant no me atrapó. Me salvó.»
- **III. Crecer** (Cripta): Salamence, *El que quería alas*; Dragonite, *El mayor que vuelve a casa* («Solo yo he encontrado el camino de vuelta.»). Herida: **Haxorus de Colmillos Rotos**, última palabra «Espérame». Resolución: hace una marca baja «Para el siguiente»; evoluciona a Haxorus.
- Phantump: «El colmillo no volvió a crecer igual. Creció él.» (`story.axew.phantump`).

## 6. Cronología

Lo que el juego permite ordenar. Desde el Eclipse no ha vuelto a salir el sol y el tiempo se cuenta en inviernos (C6, resuelta); las duraciones siguen vagas a propósito.

**Antes del juego**

1. [N] La edad de la luz (`prologue.light.1-2`).
2. [N] Algo despierta bajo la tierra y bebe el sol «día tras día» (`prologue.dimming.1`).
3. [J] Mucho antes del Eclipse: Litwick lleva al niño de la casa grande a casa; el niño crece y vive mucho, siempre con frío, y ya de viejo baja a la Sima a buscar calor (`story.litwick.2.before.1-3`, `story.litwick.2.after.2`, `sima.plea.keeper.2`; C8).
4. [J] Antes del Eclipse: la plaza con columpio; el viento levanta el trapo de Mimikyu (`story.mimikyu.2.before.1-4`). Piplup cae por el hielo (`story.piplup.2.before.2`).
5. [J] Una semana antes: Abra sueña el anillo rojo y huye (`story.abra.2.after.1-2`).
6. [N] **La noche del Eclipse Carmesí** (el sol se apaga; un reloj se para a esa hora, `story.abra.3.fragment.2.text`):
   - se abren las Mazmorras Sombrías (`prologue.dungeons.1`);
   - cae la primera gota de luz roja en la ciénaga (`world.npc.hermit.2`) y Nihilego cae por la grieta del cielo (`story.shinx.3.boss.6.pre.2`);
   - el Lago Negro se hiela entero; el hielo es negro porque debajo ya no hay luz (`world.npc.keeper.1`, `story.piplup.3.before.1`; C7);
   - la manada de Zorua cruza el Bosque (`story.zorua.2.before.1`); la madre de Cubone baja a las cuevas (`story.cubone.2.before.1`); los mayores de Axew bajan por la barranca y Trevenant salva a Axew (`story.axew.2.before.1`, `story.axew.2.after.2`); nace Shinx (`story.shinx.1.before.1`); los de la plaza se vuelven sombra (`story.mimikyu.3.before.1`).
7. [J] Tras el Eclipse: la vieja Empoleon baja bajo el hielo negro y no sube (`story.piplup.3.before.1`); la madre de Shinx sale a buscar a los perdidos (`story.shinx.3.before.2`); Abra vuelve «cuando ya no quedaba nadie a quien avisar» (`story.abra.2.after.3`); los guardianes velan sus puertas «desde que el sol se apagó» (`guardian.decidueye.pre.2`); muchos entran en las mazmorras y vuelven como sombra (`prologue.shadows.1-2`).
8. [J] «Hace tres inviernos» una Caminante baja a la Sima, vuelve once veces y a la duodécima solo sube su sombra (`sima.plea.hermit.1-2`). Antes que tú bajaron otros (`sima.plea.storyteller.2`).

**Durante el juego** (orden de un jugador típico)

9. [J] La voz; el test; despiertas como Pokémon en el Refugio (`quiz.intro.1-3`).
10. [J] Las súplicas en el borde del cráter (primera visita al pueblo, `docs/gdd.md:432`), y la boca de la Sima (`sima.scene.mouth.1-5`).
11. [J] Caen los guardianes en orden: Aegislash → Decidueye → Dhelmise → Nihilego → Froslass; el mundo reacciona (estatuas, poste, ídolo, cristal: `world.lore.*` con `after`, `src/data/world.ts:207-446`). Al cerrar el Osario, Mightyena vuelve a la tienda de su hermana (`reunion.shop.*`).
12. [J] En la Sima: tu sombra (planta 10), el primer nombre (22), umbrales de estrato, la primera vez que te pierdes (Phantump lo explica), el regreso.
13. [J] Las Sendas, capítulo a capítulo, en cualquier orden entre líneas; al cerrar el III, evolución final o despertar.
14. [B] Necrozma, el final (`docs/gdd.md:231`).

## 7. Glosario

| Término (ES) | Inglés en el juego | Qué es | Fuente |
|---|---|---|---|
| Caminante(s) de la Sima | Sima Walker(s) | Persona que contestó a la voz y renació como Pokémon; puede bajar a la Sima y volver | `lore.reborn.name`, `lore.reborn.one` |
| Eclipse Carmesí | Crimson Eclipse | El anillo rojo que no se mueve | `prologue.eclipse.1` |
| Mazmorras Sombrías | Shadow Dungeons | Las mazmorras que se abrieron con el Eclipse | `prologue.dungeons.1` |
| Sima del Eclipse | Sima del Eclipse (y «the Sima» en la frase) | La mazmorra sin fondo del cráter | `dungeon.eclipse.name`; C10, resuelta |
| Lucidez | Lucidity | El reloj de la Sima: cuánto aguantas siendo tú | `endless.score.time` |
| Perderse | get lost | Llegar a 0:00 de Lucidez | `screen.eclipse.title` |
| Sombra | shadow | Lo que queda de alguien vivo. (1) **Tu sombra**: tuya mientras te necesita; (2) **sombra enemiga**: la que ya no necesitó a su dueño (lo que vuelve de una mazmorra); (3) **sombra de Senda**: la herida de un vecino hecha forma (jefe intermedio) | `prologue.shadows.2`; `sima.scene.lost.9`; `docs/story-quests.md:52` |
| Eco del Eclipse | Echo of {species} | Un **eco**: lo que la Sima guarda de algo que bajó. Este es lo que guardó de ti, lo que tu sombra se bebió; tu forma corrompida, jefe de las plantas 10, 20... | `sima.echo.of` |
| Eco del guardián | Guardian echo | Un eco: el recuerdo que la Sima guarda de un guardián; en la Sima, «guardián» es todo jefe atado a un juramento, también los cuatro intermedios (Trevenant sale en el turno) | `endless.echo` |
| Eco mercader | Merchant echo | Un eco: el recuerdo que la Sima guarda de alguien que bajó a comerciar; el mercader de la Sima | `sima.event.merchant` |
| Guardián sin rostro | Faceless guardian | Un eco de guardián que aún no has vencido | `species.sima-faceless` |
| Sombra de alguien | Someone's shadow | Una sombra de Senda que no reconoces | `species.sima-someone` |
| Sombra extraviada | (suceso; sin nombre en pantalla) | El suceso optativo de la sombra de una Senda | `docs/gdd.md:429` |
| Herida | wound | El jefe final de una Senda: el Pokémon enorme y corrompido | `docs/story-quests.md:42-44` |
| Una herida que no es tuya | A wound that is not yours | Una herida de Senda que no reconoces | `species.sima-not-yours` |
| Heraldo del Eclipse | Herald of the Eclipse | Jefe procedural; un nombre que tu cabeza inventa | `species.sima-herald` |
| Figuraciones | Figurations | Siluetas que no están, con poca Lucidez | `menu.figurations` |
| Estrato | Stratum | Tramo de diez plantas de la Sima | `sima.band.abyss.name` |
| Senda | Path | La misión de historia de una línea | `story.mimikyu.title` |
| Fragmento de memoria | (nombre propio de cada uno) | Objeto que cuenta un recuerdo | `docs/story-quests.md:64` |
| Vínculo | (línea en la ventana de Phantump) | Línea nueva del Pokémon por capítulo cerrado | `docs/story-quests.md:67` |
| Despertar | Awaken | Lo que hace Mimikyu en vez de evolucionar | `evolve.awaken.row` |
| Esencias | Essence | Material de los retos para evolucionar | `screen.materials` |
| Juramento | oath | Lo que ata a un guardián | `prologue.guardians.1` |
| Santuario de los Juramentos | Sanctum of Oaths | Altar donde los guardianes vuelven a jurar | `shrine.title` |
| Súplicas | The pleas | Los vecinos piden que busques a alguien | `gallery.sima.plea` |
| Punto de quiebre | Breaking point | La primera vez que te pierdes | `gallery.sima.lost` |
| El turno de esta noche | (reto diario) | El reto diario, el mismo para todo el pueblo | `endless.entry.daily` |
| Hoguera | Bonfire | Punto de vuelta tras un jefe intermedio | `bonfire.lit` |
| La voz | (la voz) | Quien pregunta «¿Me oyes?»; nunca se dice quién es | `prologue.voice.1`; `docs/sima-redesign.md:92` |

**Léxico ES↔EN fijo** (práctica 18). Los pares de arriba son los que usa hoy `en.json`. C10 está fijado: «Sima» no se traduce («Sima del Eclipse», «the Sima», «Sima Walkers»). C11 está fijado (dueño, 27-10-2026): **«La sombra es tuya, el eco es de la Sima»** / *"The shadow is yours; the echo belongs to the Sima."* Sombra / shadow = lo que queda de alguien vivo (tu sombra, la sombra enemiga, la sombra de Senda); eco / echo = lo que la Sima guarda de algo que bajó (eco de guardián / guardian echo, Eco del Eclipse / Echo of {species}, eco mercader / merchant echo). Los nombres en pantalla no cambian.

## 8. Misterios abiertos

| # | Pregunta | Qué dice el juego | Respuesta registrada | Plan |
|---|---|---|---|---|
| M1 | ¿Quién es la voz? | «…¿Me oyes?» (`prologue.voice.1`, `sima.scene.lost.4`) | **La voz es tu propia sombra** (dueño, 27-10-2026): te llamó cuando moriste como humano, porque una sombra sin cuerpo no puede bajar ni beber; contestaste y despertaste en un Pokémon. Los Caminantes no reencarnan por suerte: su sombra los trae porque los necesita | Nunca en el juego |
| M2 | ¿Qué bebe la luz? | «Algo sigue devorando la luz» (`prologue.guardians.2`); «más allá de vuestro cielo» (`guardian.nihilego.post.2`) | **Necrozma** (dueño, 27-10-2026): el Eclipse Carmesí es Necrozma delante del sol, bebiéndoselo; vino del Ultraespacio; el anillo rojo es el borde del sol ardiendo alrededor de su cuerpo (sección 2, «Necrozma delante del sol»; `docs/gdd.md:231`) | Revelar al final; no se nombra antes |
| M3 | ¿Qué hay detrás de las puertas selladas? | «Nadie sabe si protege al mundo de lo que hay detrás, o a lo que hay detrás del mundo.» (`dungeon.crypt.lore.2`) | **El reverso del mundo** (dueño, 27-10-2026): detrás de las puertas está el lado de Giratina, adonde van las sombras que ya nadie necesita. La frase es verdad en los dos sentidos: el Rey protege al mundo de lo que hay detrás y a lo que hay detrás del mundo (enlaza con D11) | Nunca en el juego |
| M4 | ¿Qué juramento ata a cada guardián? | «que ya nadie recuerda» (`prologue.guardians.1`); Dhelmise: guardar a los hundidos (`guardian.dhelmise.pre.2`) | **Una puerta cada uno** (dueño, 27-10-2026): antes del Eclipse cada guardián juró mantener cerrada una puerta contra el hambre (el de Dhelmise, guardar a los hundidos, ya está en el juego). Nihilego no tiene juramento porque no es de aquí: es un Ultraente que vino con Necrozma | Nunca en el juego |
| M5 | ¿Qué hay al fondo de la Sima? | «Allí abajo está el otro cielo» (`sima.scene.lost.12`) | **El otro cielo** (dueño, 27-10-2026): la Sima es la herida que Necrozma abrió al atravesar el mundo, y su fondo es el otro cielo, de donde vino: arriba y abajo se tocan (`docs/sima-redesign.md:96`) | Revelar al final; «Lo que hay al final no se enseña» hasta entonces |
| M6 | ¿Qué reino se hundió entero? | Torres a lo lejos en el Estrato V (`sima.band.abyss.lore.3`) | **Ultra Megalópolis** (dueño, 27-10-2026): la ciudad que Necrozma dejó a oscuras antes que la nuestra (canon de Ultrasol y Ultraluna) | Revelar al final, con M2 |
| M7 | ¿Quién empujaba el columpio? | `sima.plea.gacha.1-2` | **El Pikachu al que Mimikyu imita** (dueño, 27-10-2026). No estaba en la plaza la noche del Eclipse: empujaba el columpio antes. Tras el Eclipse bajó a las mazmorras a buscar a sus amigos (los de la plaza, que se volvieron sombra) y no volvió (`sima.plea.gacha.2`). Su sombra, que ya no lo necesitaba, subió sola y se sienta en el columpio (`story.mimikyu.2.boss.6.pre.1`), como la sombra de la Caminante en el borde (`sima.plea.hermit.2`) | Nunca en el juego |
| M8 | ¿Qué fue de la manada de Zorua, de la madre de Cubone, de la hermana de Poochyena, de la vieja Empoleon, de la madre de Shinx, de los mayores de Axew? | Se buscan en las súplicas; las Sendas resuelven el duelo, no el paradero | **La manada de Zorua** (dueño, 27-10-2026; respuesta interna, no está en el juego): la manada que perdió Gastly es la de Zorua. Cruzaron la niebla blanca y la niebla se los quedó: ahora son sombras que llevan caras ajenas (de ahí «no te fíes de sus caras», `sima.plea.storyteller.4`). La marca de garra de la piedra del camino que apunta a casa la dejó la madre de Zorua antes de entrar, para que Zorua supiera volver (`story.zorua.3.fragment.2.text`). Zorua se quedó fuera por pequeño; por eso se disfraza: para no estar solo. Los demás: ninguna | Manada de Zorua: nunca en el juego por ahora; posible capítulo extra o la Sima. Los demás: sin plan (la Sima es el sitio natural) |
| M9 | ¿Qué cielo se ve en el cristal caído y quién empuja la puerta? | `world.lore.crystal.2-3` | **El Ultraespacio y Necrozma** (dueño, 27-10-2026): el cristal caído es un trozo de Necrozma y muestra el cielo de donde vino; lo que empuja la puerta es él, aún con hambre (`docs/species-candidates.md:205`) | Revelar al final |
| M10 | ¿Por qué los nativos no tienen la sombra de los Caminantes? | «A los que bajan sin una, la Sima se los queda» (`sima.scene.lost.10`) | **Nadie los llamó** (dueño, 27-10-2026): los nativos no tienen esa sombra porque nunca murieron y volvieron; la sombra de un Caminante es la que lo llamó (respuesta de M1) | Nunca en el juego |
| M11 | ¿Quién talló «La sima no tiene fondo. Solo más eclipse»? | `world.lore.crater.3` («un grabado reciente») | **La Caminante que volvió once veces** (dueño, 27-10-2026), antes de su duodécima bajada | Nunca en el juego |
| M12 | ¿Quién dejó la pluma de búho tibia y la espada rota en el ídolo? | `world.lore.knight.3`, `world.lore.idol.2` | **Tú** (dueño, 27-10-2026): son de Decidueye y de Aegislash, los guardianes que vences en cada partida; la pluma está tibia porque acaba de pasar | Nunca en el juego |
| M13 | ¿Qué cuesta llevar la forma de otro en la Sima? | Solo se entra en una Senda con la forma de su línea (`challenges.text`); en la Sima, la sombra de una Senda sale sin nombre hasta que cierras su capítulo (`docs/gdd.md:429`). Nada sobre el precio | «Llevar la forma de otro deja que su herida y tu sombra se conozcan; por eso la sombra de la Senda tiene tu tamaño y su cara» (dueño, 27-10-2026) | Parcial / más adelante |

## 9. Contradicciones e incoherencias

| # | Qué choca | Un lado | El otro lado | Estado |
|---|---|---|---|---|
| C1 | **¿Quién eres en una Senda?** Eres el Pokémon (el reto solo se juega con una forma de su línea) y a la vez su acompañante («Baja contigo», «tú»). Además el pueblo tiene su propio Cubone, Litwick y Mimikyu, y el test puede convertirte en uno de ellos | `quiz.result.species`, `src/data/quiz.ts:18`; `challenges.text`; `docs/gdd.md:422` (las Sendas son el pasado del propio Pokémon jugable) | `challenge.cubone.lore` («Baja con él»), `story.mimikyu.1.bond` («Te he guardado la mejor tela del puesto», el Mimikyu del puesto); `src/data/world.ts:350-362`; `src/data/town.ts:224` | **Resuelta** (dueño, 27-10-2026, D-B): las Sendas son heridas de otros, casi siempre de los vecinos (el Cubone pescador es el Cubone de la Senda; igual Litwick y Mimikyu). Para bajar con ellos la Sima te hace llevar su forma, por eso solo se juegan con su línea y por eso «baja contigo». Si el test te hizo Cubone, eres otro Cubone. Arreglado `docs/gdd.md:423` y `docs/sima-redesign.md:11`; ningún texto del jugador decía que la Senda fuera tu pasado. Zorua, Abra, Piplup, Shinx y Axew tienen vecino desde el 27-10-2026 (sección 4, «De quién es cada Senda») |
| C2 | **Hacia dónde tira tu sombra**: el canon dice hacia arriba; la decisión del dueño de hoy dice hacia abajo | `sima.scene.lost.10`, `screen.eclipse.text`, `sima.plea.oracle.2`; `docs/sima-redesign.md:7` | Decisión del 27-10-2026 (sección 10, D1) | **Resuelta** (dueño, 27-10-2026, D-A): mientras bajas tira hacia abajo; al perderte te sube porque necesita un cuerpo vivo. Reescritos `sima.scene.lost.10`, `sima.scene.lost.13`, `screen.eclipse.text`, `sima.plea.oracle.2`; `docs/gdd.md:422`, `docs/sima-redesign.md:7` |
| C3 | **Tu sombra es enemiga y salvadora a la vez**: el Eco es «la parte de ti que el eclipse ya se ha bebido» y hay que vencerlo; la misma sombra te sube cuando te pierdes | `sima.scene.own-shadow.3`, `sima.scene.own-shadow.4` | `sima.scene.lost.5`, `sima.scene.return.1` | **Resuelta** (D-A): no es salvadora; te guarda porque te necesita, y cada bajada se bebe más de ti. El Eco es lo ya bebido, por eso se vence |
| C4 | **Cómo se vuelve uno sombra**: el prólogo dice que al entrar en una mazmorra y volver; Mimikyu dice que los de la plaza se volvieron sombra al llegar el Eclipse | `prologue.shadows.2` (`src/i18n/es.json:405`) | `story.mimikyu.3.before.1` (`src/i18n/es.json:2387`); `docs/story-quests.md:79` | **Resuelta** (dueño, 27-10-2026): una sombra es lo que queda cuando tu sombra ya no te necesita. Normalmente pasa despacio (cada bajada se bebe un poco más de ti: el prólogo, la Caminante que volvió once veces); la noche del Eclipse pasó de golpe a los que estaban en la plaza, y por eso esa noche es la herida de todo el pueblo. Ningún texto lo contradice: sin cambio de texto (sección 2, «Cómo se vuelve uno sombra»). **Matiz abierto** (lo decide el dueño más adelante): `sima.plea.hermit.2` («…su sombra subió sola y se quedó sentada en el borde, esperándola») hace que la sombra, ya sin dueña, siga esperándola; se deja sin cambiar |
| C5 | **Género de Litwick**: guardiana en el pueblo, masculino en su Senda | `town.name.keeper` (`src/i18n/es.json:721`, «Guardiana de la llama») | `story.litwick.3.before.3` («si se hace pequeño», `src/i18n/es.json:2819`), `story.litwick.3.voice.mid` (`src/i18n/es.json:2825`) | **Resuelta** (dueño, 27-10-2026): Litwick es femenina; la guardiana y la de la Senda son la misma. Cambiadas a femenino `challenge.litwick.lore` («Baja con ella»), `challenge.litwick.3.floor.7` («esperándola»), `story.litwick.1.boss.7.post.1` («como si la conociera»), `story.litwick.3.before.3` («si se hace pequeña»), `story.litwick.3.voice.mid` («Me estoy haciendo pequeña»). El inglés ya decía «it» |
| C6 | **El paso del tiempo**: sin días ni ciclo; «No se hizo de día»; pero la luna sale, hay inviernos, años y «mañana» | `docs/gdd.md:23`, `docs/gdd.md:523`; `story.shinx.1.fragment.1.text` (`src/i18n/es.json:1894`); `story.shinx.1.before.2` | `story.cubone.1.before.1` («La luna aún sale», `src/i18n/es.json:2585`); `sima.plea.hermit.1` («Hace tres inviernos», `src/i18n/es.json:3159`); `story.zorua.2.boss.6.pre.1` («Hace años»); `sima.scene.lost.14` («Mañana») | **Resuelta** (dueño, 27-10-2026): desde el Eclipse el sol no ha vuelto a salir; el tiempo pasa (frío y menos frío; los inviernos se cuentan por el hielo, no por la luz); la luna sale, el sol no. «No se hizo de día» es literal, «La luna aún sale» se queda (lo único de su madre que aún sube), «tres inviernos» y «años» encajan, «mañana» es una forma de hablar, y el Refugio del Ocaso se llama así por haberse quedado en el último anochecer. Sin cambio de texto; `docs/gdd.md:23` y `docs/gdd.md:523` lo dicen (sección 2, «La noche que no acaba») |
| C7 | **¿El lago está helado o es agua negra?** Piplup: «el lago se heló negro»; la aldea: agua negra con embarcadero donde Cubone pesca | `story.piplup.3.before.1` (`src/i18n/es.json:1768`) | `world.npc.keeper.1` (`src/i18n/es.json:727`), `world.npc.fisher.1` (`src/i18n/es.json:724`); `docs/gdd.md:529` | **Resuelta** (dueño, 27-10-2026): el Lago Negro es el lago de Piplup; la noche del Eclipse se heló entero y el hielo es negro porque debajo no hay luz; Cubone pesca por un agujero que mantiene abierto junto al embarcadero. Cambiados `world.npc.keeper.1` y `world.npc.fisher.1`; `docs/gdd.md:529`. El mapa aún dibuja el lago como agua (arte pendiente) |
| C8 | **La casa grande**: en la súplica sigue encendida y el niño bajó a buscar calor; en la Senda el niño vivió mucho y las lámparas se apagan | `sima.plea.keeper.2-3` (`src/i18n/es.json:3152-3153`) | `story.litwick.2.after.1-2` (`src/i18n/es.json:2794-2795`), `story.litwick.2.bond` | **Resuelta** (dueño, 27-10-2026): el niño vivió mucho, siempre con el frío que Litwick le dejó al comer «solo un poco», y ya de viejo bajó a la Sima a buscar calor. Ella nunca fue a verle y enciende las lámparas por si vuelve; su Senda es aceptar que no volverá, por eso las apaga. Cambiado `sima.plea.keeper.2` («Una noche, ya de viejo, bajó a buscar calor.») |
| C9 | **Mar o lago**: Empoleon mira «el mar» y Lapras es «el mar que lleva a los demás» en una Senda de lago | `story.piplup.3.after.3` (`src/i18n/es.json:1791`) | `challenge.piplup.name` («La Senda del Lago Helado») | **Resuelta** (dueño, 27-10-2026): el lago desagua al mar, más allá; por ahí se fueron los demás (Empoleon mira «el mar»; Lapras es «el mar que lleva a los demás»), y el hielo dejó a Piplup aislado. Sin cambio de texto |
| C10 | **Sima / Chasm** en inglés: el nombre de la mazmorra se traduce y en otros textos no | `en.json:458` (`dungeon.eclipse.name`: «Eclipse Chasm») | `en.json:3084` («The Sima del Eclipse»), `en.json:3086`, `en.json:3131` («the Sima»); `lore.reborn.name` («Sima Walkers») | **Resuelta** (27-10-2026): en inglés «Sima» no se traduce: `dungeon.eclipse.name`, `world.sima.name`, `endless.score`, `gallery.group.sima` = «Sima del Eclipse»; «the Sima» en `endless.entry.title`, `endless.board.*`, `endless.coins.rate`, `sima.summary.title`, `achievement.family.depth`, `world.lore.crater.1`, `world.lore.crater.3`, `sync.card.progress` |
| C11 | **«Eco» y «sombra» con varios significados**: Eco del Eclipse (tú), eco del guardián, eco mercader; sombra (enemigo), sombra propia, sombra de Senda | `sima.echo.of`; `endless.echo`; `sima.event.merchant` | `prologue.shadows.2`; `sima.scene.lost.9`; `docs/story-quests.md:52` | **Resuelta** (dueño, 27-10-2026): «La sombra es tuya, el eco es de la Sima». Sombra es lo que queda de alguien vivo; eco, lo que la Sima guarda de algo que bajó. Los tres sentidos de cada palabra son casos de esa regla, no conceptos distintos. Sin cambio de texto (sección 2, glosario) |
| C12 | **Trevenant como «eco del guardián»**: es jefe intermedio, no guardián, y aun así su eco sale como «Eco del guardián» | `docs/gdd.md:207` (los ocho jefes, Trevenant entre los intermedios) | `docs/gdd.md:383`; `endless.echo` | **Resuelta** en el GDD (27-10-2026): en la Sima «guardián» es todo jefe atado a un juramento (el Santuario cuenta los ocho, `shrine.count`), así que «Eco del guardián» y «Guardián sin rostro» valen para Trevenant; el título estricto «Guardián de {dungeon}» (`shrine.role.guardian`) sigue siendo de los cuatro. Sin cambio de texto (`docs/gdd.md:383`) |
| C13 | **El gacha «Próximamente»**: Phantump y el GDD dicen que el puesto aún no existe; existe y lo lleva Mimikyu | `world.npc.oracle.1` (antes `src/i18n/es.json:735`, sin usar en `src/data/world.ts:376`); `docs/gdd.md:529` | `town.gacha.1`, `gacha.title`; `docs/gdd.md:1048` | **Resuelta** (27-10-2026): `world.npc.oracle.1` borrada (nada la usaba); el GDD ya no dice «Próximamente» (`docs/gdd.md:529`, `docs/gdd.md:1281`) |
| C14 | **Retos frente a Sendas**: la tabla de retos pone a guardianes e intermedios como jefe de cada reto; hoy el jefe final de cada reto es su herida | `docs/gdd.md:1037-1046` | `src/data/story/cubone.ts:44-47` (y los demás `*_ROADS`); `docs/story-quests.md:50` | **Resuelta** (27-10-2026): la tabla del GDD da los tres caminos y la herida de cada Senda, según `*_ROADS` (`docs/gdd.md:1037-1046`) |
| C15 | **Tipos de la herida de Zorua**: el comentario dice Normal y Fantasma; los datos, solo Fantasma | `src/data/story/zorua.ts:18`, `src/data/story/zorua.ts:32` | `src/data/story/zorua.ts:33`; `docs/story-quests.md:117` | **Resuelta** (27-10-2026): el comentario dice ahora solo Fantasma |
| C16 | **Dónde tararea la madre de Cubone**: el comentario la pone entre los túmulos del pantano; el capítulo II va por las cuevas | `src/data/story/cubone.ts:9-10` | `src/data/story/cubone.ts:46`; `challenge.cubone.2.floor.7` | **Resuelta** (27-10-2026): el comentario la pone en las cuevas donde bajó |
| C17 | **Abra volvió «cuando ya no quedaba nadie»**, pero el pueblo está habitado y le dejaron una manta | `story.abra.2.after.3` (`src/i18n/es.json:1580`) | `story.abra.3.fragment.1.text` (`src/i18n/es.json:1591`) | **Resuelta** (lectura equivocada, 27-10-2026): el texto dice «cuando ya no quedaba nadie a quien avisar», no «nadie»: el pueblo sigue habitado y le dejó la manta. Sin cambio de texto |
| C18 | **Arriba o abajo**: el hambre está «bajo la tierra» y viene «de un cielo sin sol» | `prologue.hunger.1` (`src/i18n/es.json:396`) | `guardian.nihilego.pre.2` (`src/i18n/es.json:886`) | **Resuelta** (dueño, 27-10-2026): Necrozma vino de otro cielo y abrió la Sima al atravesar el mundo; su fondo es ese otro cielo, así que el hambre está «bajo la tierra» y viene «de un cielo sin sol» a la vez. Antes nota de diseño, ahora respuesta (M5; sección 2). Sin cambio de texto |
| C19 | **La Sima sellada**: un texto dice que la Sima no deja pasar «Todavía»; la Sima está abierta desde el principio | `world.sealed.missing` (`src/i18n/es.json:719`) | `docs/gdd.md:381`; `docs/sima-redesign.md:10` | **Resuelta** (27-10-2026): `world.sealed.missing` dice ahora «Algo cierra el paso. Por aquí no se puede bajar.», sin decir que la Sima esté sellada |
| C20 | **La manada de Zorua**: Gastly dice que no salió del bosque; la Senda insinúa un camino de vuelta a la aldea | `sima.plea.storyteller.4` (`src/i18n/es.json:3146`) | `story.zorua.2.boss.7.post.1`, `story.zorua.3.fragment.2.text` | **Resuelta**: no es una contradicción sino un misterio (dueño, 27-10-2026); pasa a M8 con respuesta interna. Sin cambio de texto |

## 10. Ideas de diseño aún no implementadas (NO CANON AÚN)

> Nada de esta sección es canon. Si choca con el juego, manda el juego hasta que se reescriba.

- **D1. La sombra que tira hacia abajo** *(en parte canon desde el 27-10-2026)*. El tirón hacia abajo mientras bajas pasó a la regla del mundo con la decisión D-A del dueño (sección 2, «La sombra propia»; C2 y C3 resueltas). Lo que D-A no adopta: «si caes sin Lucidez tu sombra se queda abajo» (al perderte, tu sombra te sube porque aún te necesita) y «la Lucidez es la resistencia» (no está escrito así en el juego). **Sigue NO CANON**: abajo puedes encontrar las sombras de tus amigos (amigos añadidos por nombre de usuario o por código de amigo, como en PokéSurvivor) o Caminantes generados que no son personas; **liberar la sombra de un amigo le avisa**. Con D-A, esas sombras son sombras que ya no necesitaban a su dueño, como la de la Caminante de Croagunk (`sima.plea.hermit.2`). Tono inspirado en Made in Abyss y Dark Souls sin copiar nombres ni términos.
- **D2. Necrozma**, jefe final bajo la tierra, nunca nombrado [B] (`docs/gdd.md:231`; plan de fases en `docs/species-candidates.md:252`).
- **D3. Mazmorras extra**: Osario Helado (Froslass) y Observatorio Roto antes del final (Dusknoir o Lunala, «the gatekeeper of the dead before the eclipse throne») [B] (`docs/species-candidates.md:231-232`).
- **D4. Volver a ver las cinemáticas** desde el menú: hecho como Galería (`src/app/lore-gallery.ts:9-16`); ya no es borrador.
- **D5. Las sombras de las Sendas en el Santuario** de los Juramentos [B] (`docs/story-quests.md:170`).
- **D6. Cinemáticas de Senda en cooperativo** y fondos propios por Senda [B] (`docs/story-quests.md:171-172`).
- **D7. Lecturas del pacto y los sucesos de la Sima** como paranoia (Altar = negociar con lo que te vuelve loca; Sabueso = la idea fija; Nido = un pensamiento que se repite) [B]: diseño, no texto en el juego (`docs/sima-redesign.md:113-124`).
- **D8. Las etapas del duelo** como nombres alternativos de los estratos [B], descartada a favor de las actuales (`docs/sima-redesign.md:159`).
- **D9. La herida de una Senda sin cerrar con la silueta de otra** [B] (`docs/sima-redesign.md:339`).
- **D10. Lore de origen anterior** de las mazmorras en inglés, distinto del actual (rey cuya espada fue poseída, viajeros que se vuelven árboles) [B] (`docs/species-candidates.md:135`, `docs/species-candidates.md:157`): superado por `dungeon.*.lore`.
- **D11. El arco legendario: «pedirle a dios»** [B]: una misión con Dialga (el tiempo del cielo atascado: el anillo que no se mueve), Palkia (el espacio roto de la Sima), Giratina (Pokémon sombra en el canon; el Mundo Distorsión, adonde quizá van las sombras que ya no necesitan a su dueño) y Arceus, también corrompido. Arceus se gana cerrando su Senda (nunca en el gacha), empieza sin sus 16 tablas y las recupera en la Sima; cada tabla desbloquea un tipo.
- **D12. Lunala sosteniendo la luna** [B]: la luna es lo único que Necrozma no se ha comido (por eso sigue saliendo); gancho para Lunala.
- **D13. Regla para cualquier legendario futuro** [B]: tiene que ahondar el lore que ya existe (tercera ley de Sanderson: ampliar antes que añadir), nunca traer una historia aparte.

## 11. Mapa general (Mermaid)

```mermaid
graph TD
  voz["La voz"] -->|despierta a| caminantes["Caminantes de la Sima"]
  hambre["Lo que bebe la luz"] -->|causa| eclipse["Eclipse Carmesí"]
  eclipse -->|abre| mazmorras["Mazmorras Sombrías"]
  mazmorras -->|devuelven| sombras["Sombras"]
  mazmorras --> guardianes["Guardianes y juramentos"]
  guardianes --- aegislash["Aegislash"]
  guardianes --- decidueye["Decidueye"]
  guardianes --- dhelmise["Dhelmise"]
  guardianes --- nihilego["Nihilego"]
  nihilego -->|cayó en| cienaga["Ciénaga del Cielo Roto"]
  eclipse -->|abre| sima["Sima del Eclipse"]
  caminantes -->|bajan a| sima
  caminantes -->|tienen| sombraPropia["Tu sombra"]
  sombraPropia -.->|es| eco["Eco del Eclipse"]
  sombraPropia -->|te sube al perderte: te guarda| crater["Cráter del Eclipse"]
  sombraPropia -->|tira hacia abajo al bajar| sima
  sima -->|mide| lucidez["Lucidez"]
  sima --> heraldos["Heraldos"]
  sima --> heridas["Heridas de las Sendas"]
  phantump["Phantump"] -->|explica| caminantes
  phantump -->|vive en| lago["Aldea del Lago Negro"]
  refugio["Refugio del Ocaso"] --> suplicas["Las súplicas"]
  suplicas -->|piden buscar en| sima
  sendas["Las ocho Sendas"] -->|terminan en| heridas
  sendas --- mimikyu["Mimikyu"]
  sendas --- cubone["Cubone"]
  sendas --- litwick["Litwick"]
  sendas --- zorua["Zorua"]
  cubone -->|vive en| lago
  litwick -->|vive en| lago
  mimikyu -->|vive en| refugio
  sendas --- abra["Abra"]
  sendas --- piplup["Piplup"]
  sendas --- shinx["Shinx"]
  sendas --- axew["Axew"]
  zorua -->|vive en| lago
  piplup -->|vive en| lago
  abra -->|vive en| refugio
  axew -->|vive en| refugio
  shinx -->|vigila| crater
  eclipse -->|deja| nocheSinFin["La noche que no acaba"]
  hambre -->|es, se revela al final| necrozma["Necrozma"]
  necrozma -->|abrió| sima
  sombrasAmigos["Sombras de amigos"] -.->|borrador| sima
  classDef draft stroke-dasharray: 5 5;
  class sombrasAmigos draft;
```

El grafo completo (todas las Sendas, sus jefes y lugares) está en `docs/lore/lore-graph.json` y se explora con `docs/lore/lore-graph.html`.

## 12. Auditoría según buenas prácticas

Aplicación de la lista de `docs/lore/buenas-practicas.md` a este lore. Cumple / parcial / no cumple.

| # | Punto | Estado | Hallazgos |
|---|---|---|---|
| 1 | Reglas duras de la Lucidez y del tirón de la sombra, escritas y fieles al código | **Parcial** | Las cifras están escritas y en el código (`docs/gdd.md:387`, `endless.entry.clock`), y la Lucidez se nota jugando. La regla del tirón tenía dos versiones (C2); desde el 27-10-2026 tiene una (D-A): hacia abajo al bajar, hacia arriba al perderte porque te necesita (`sima.scene.lost.10`). El tirón no es una regla jugable hoy: «te pierdes» es solo la pantalla final (`screen.eclipse.text`). Ninguna resolución de Senda usa reglas sobrenaturales: se resuelven por gestos (abrazar, pedir la mano), bien. |
| 2 | Todo poder con su límite, su debilidad y su coste | **Parcial** | Tienen coste: la Lucidez (tiempo), el Altar (cada don con su precio, `sima.shrine.curse`), la sombra extraviada (cuesta tiempo, paga tiempo, `docs/sima-redesign.md:186`), la luz de Litwick (se come a quien guía). Sin coste escrito: la reencarnación, volver de la Sima (siempre gratis salvo «no tientes a tu sombra», `sima.scene.lost.13`, que no tiene regla), evolucionar con Phantump (solo coste económico). |
| 3 | Todo misterio con respuesta registrada y plan | **Cumple** | Desde el 27-10-2026 los trece misterios tienen respuesta guardada y plan (sección 8): M2, M5, M6 y M9 se revelan al final; los demás, nunca en el juego. M13 es parcial. |
| 4 | Qué cuenta cada mecánica | **Parcial** | Bien: perderse es «tu sombra te sube» (`screen.eclipse.text`), marca y no derrota; el reto diario es «el turno de esta noche» (`endless.entry.daily`); el Eco crece porque «cada planta lo hace más tuyo» (`sima.echo.line.3`). Sin contar: morir en una mazmorra normal («Has caído», `screen.defeat.title`) no tiene lectura de mundo; volver a la hoguera repite plantas sin explicación (`bonfire.goText`); el gacha («Cada cápsula trae a alguien nuevo», `town.gacha.1`) no dice de dónde salen los Pokémon nuevos ni si son Caminantes. |
| 5 | Qué persiste entre muertes y reencarnaciones | **Parcial** | El juego dice que el Caminante conserva recuerdos y heridas (`sima.scene.lost.9`) y que la sombra te devuelve; la memoria del jugador cambia nombres en la Sima (`src/app/sima-lore.ts:11-18`) y la primera vez que te pierdes se abre la explicación de Phantump: la muerte sí desbloquea narrativa. No dice qué se pierde al volver (el modo puro empieza a nivel 1, `endless.entry.pure`, sin razón de mundo), ni por qué el nivel y los objetos se pierden entre partidas. |
| 6 | Herida → Mentira → Deseo y Necesidad, con la Mentira hecha juego | **Cumple** | Las ocho Sendas tienen herida, mentira y resolución claras (sección 4, tabla), y la mentira es el jefe final, que el Pokémon reconoce como suyo en el III: «Ese soy yo si...» en Mimikyu, Abra, Piplup, Shinx y Axew (`story.mimikyu.3.boss.7.pre.2`, `story.abra.3.boss.7.pre.2`, `story.piplup.3.boss.7.pre.2`, `story.shinx.3.boss.7.pre.2`, `story.axew.3.boss.7.pre.2`), «Eres mi hambre» en Litwick (`story.litwick.3.boss.7.pre.2`), «tú eres yo» en Zorua (`story.zorua.3.boss.7.pre.2`) y «Te he llevado puesto» en Cubone (`story.cubone.3.boss.7.pre.2`). Las cartas nombran la mentira (Mimikyu «No Me Mires», Piplup «Ni Una Baya», `docs/story-quests.md:81`, `docs/story-quests.md:139`). Matiz: el Deseo frente a la Necesidad no está escrito como tal en ningún documento. |
| 7 | Trauma con respeto | **Cumple** | Cada Pokémon tiene rasgos fuera del trauma (Shinx y la nariz, `story.shinx.1.bond`; Abra «despejadísimo», `story.abra.3.voice.arrive`); el detalle nunca es gráfico («Lo que hay debajo del trapo no se describe nunca», `docs/story-quests.md:13`); la herida no se vence: se abraza o se duerme (`story.cubone.3.boss.7.post.1`, `story.mimikyu.3.boss.7.post.1`, `story.axew.3.boss.7.post.1`). Riesgo: la mecánica sí es «vencer» (barra de vida, captura), ver punto 8 de las prácticas. |
| 8 | Anclas de canon citadas; desviaciones deliberadas | **Parcial** | `docs/story-quests.md` da la inspiración de cada línea (por ejemplo `docs/story-quests.md:79`, `docs/story-quests.md:95`), pero sin citar entradas concretas de la Pokédex ni fuentes. No hay lista de desviaciones del canon. Desviaciones visibles: Mimikyu «despierta» en vez de evolucionar (`docs/gdd.md:1033`); las sombras con alas no vuelan; las sombras psíquicas o eléctricas son Fantasma (`docs/story-quests.md:129`, `docs/story-quests.md:149`). |
| 9 | Nada copiado | **Cumple** (según lo revisado) | La regla está escrita (`docs/story-quests.md:16`, «Nunca se copia ni se parafrasea de cerca»); los nombres de heraldos son sílabas propias (`src/data/herald-words.ts:4-8`); «Caminantes de la Sima» es un guiño a Dark Souls 3 sin copiar el nombre (`docs/sima-redesign.md:11`). Sin auditoría frase a frase contra la Pokédex. |
| 10 | Cada entrada con nivel y fuente | **Cumple desde hoy** | Esta biblia marca [N]/[J]/[B] y cita fuente; el grafo marca canon/diseño. Antes no existía. |
| 11 | Registro de cambios y contradicciones | **Parcial** | Hay decisiones fechadas en `docs/sima-redesign.md:5-21` y en el GDD, y esta biblia abre el registro (sección 13) y la tabla de contradicciones (sección 9), y desde el 27-10-2026 están resueltas C1 a C17 y C19, C20 pasa a misterio (M8), además de C18. |
| 12 | Glosario con un término por concepto | **Cumple** desde el 27-10-2026 | «Sombra» y «eco» tienen una definición cada uno (C11, resuelta) y sus usos son casos de ella; «Sima» sin traducir (C10). Queda: «Sombra extraviada» no tiene nombre en pantalla. |
| 13 | Una sola cronología | **Parcial** | Desde el 27-10-2026 el paso del tiempo tiene regla (C6, resuelta: el sol no ha vuelto a salir, la luna sí, los inviernos se cuentan por el hielo). Sigue sin fijarse cuánto ha pasado entre el Eclipse y el juego. |
| 14 | Mapa de entrega; columna y fragmentos por Senda | **Cumple** en las Sendas, **parcial** fuera | Cada Senda tiene columna (cinemática antes y después) y fragmentos opcionales (`docs/story-quests.md:60-67`), y todo hecho de esta biblia dice cómo llega. Pero lo que explica el mundo (qué son los Caminantes) solo llega si te pierdes en la Sima por primera vez (`sima.scene.lost.7-14`): quien nunca agota la Lucidez no se entera. |
| 15 | Tono por zona; calidez y esperanza | **Cumple** | Calidez en los vínculos y los finales de Senda (`story.piplup.3.bond`, «Ayer pedí ayuda para cargar la leña»), pavor en la Sima y el pantano, asombro en el Estrato V y el mirador. La esperanza se mantiene: «Casi siempre volvéis» (`sima.scene.lost.7`), y Phantump ve cosas buenas al cerrar cada Senda (`story.*.3.after.4`). |

**Arreglos, por prioridad**

1. ~~**Decidir C2 y reescribir el tirón de la sombra** (D1) en un solo sitio: reglas, textos y GDD a la vez. Es la regla central y hoy tiene dos versiones.~~ Hecho el 27-10-2026 (D-A).
2. ~~**Responder C1** (quién eres en una Senda y quiénes son los Cubone, Litwick y Mimikyu del pueblo). Toca la premisa de los Caminantes.~~ Hecho el 27-10-2026 (D-B); los ocho vecinos están en el mundo desde el mismo día.
3. **Guardar una respuesta para cada misterio** de la sección 8, aunque el plan sea «nunca» (M1, M3, M4, M8 primero).
4. ~~**Fijar el léxico**~~: C10 y C11 hechos el 27-10-2026.
5. ~~**Fijar si hay noches y días** (C6).~~ Hecho el 27-10-2026: el sol no ha vuelto a salir. Falta la duración desde el Eclipse.
6. **Dar razón de mundo a las mecánicas sin lectura** (morir fuera de la Sima, la hoguera, de dónde vienen los Pokémon del gacha) y escribir el coste de volver.
7. **Lista de desviaciones del canon** y citas de la Pokédex por línea (punto 8).
8. ~~**Arreglos menores de texto o docs**~~: C5, C9, C13, C14, C15 y C16 hechos el 27-10-2026.

## 13. Registro de cambios

| Fecha | Cambio | Fuente |
|---|---|---|
| 25-10-2026 | GDD v0.3: prólogo, Eclipse Carmesí, mazmorras y guardianes, Necrozma como final sin nombrar | `docs/gdd.md:3`, `docs/gdd.md:216-231` |
| 26-10-2026 | Sendas: diseño y piloto de Mimikyu; luego las ocho, con un camino por capítulo; Mimikyu despierta en vez de evolucionar | `docs/story-quests.md:3`, `docs/story-quests.md:48`; `docs/gdd.md:1033` |
| 26-10-2026 | Lore de la Sima: razón A (a por los que no volvieron), Lucidez, Sendas sin cerrar sin nombre, súplicas y cinemáticas, Caminantes de la Sima, Figuraciones. **Retcon**: el reloj ya no «se traga la planta», ahora «te pierdes» | `docs/sima-redesign.md:5-21`, `docs/sima-redesign.md:303-311` |
| 27-10-2026 | Súplicas también para partidas anteriores a ellas («que si no se las pierden»); Galería de cinemáticas | `docs/gdd.md:432`; `src/app/lore-gallery.ts:9-16` |
| 27-10-2026 | Decisión del dueño: la sombra tira hacia abajo y la Lucidez es la resistencia; sombras de amigos. **Retcon pendiente** de C2 | Sección 10, D1 |
| 27-10-2026 | Se crea esta biblia, el grafo y la auditoría | `docs/lore/` |
| 27-10-2026 | **Retcon** (decisión del dueño, D-A): la sombra tira hacia abajo mientras bajas; al perderte te sube solo porque necesita un cuerpo vivo (te guarda, no te salva); cada bajada se bebe más de ti; la Caminante de Croagunk es el final del camino. Resuelve C2 y C3. Motivo: la regla central tenía dos versiones | `sima.scene.lost.10`, `sima.scene.lost.13`, `screen.eclipse.text`, `sima.plea.oracle.2`; `docs/gdd.md:422`; `docs/sima-redesign.md:7` |
| 27-10-2026 | **Retcon** (decisión del dueño, D-B): las Sendas son heridas de otros, casi siempre de los vecinos, no tu pasado; la Sima te hace llevar su forma; nuevo misterio M13. Resuelve C1. Motivo: eras a la vez el Pokémon y su acompañante, y el pueblo tenía su propio Cubone, Litwick y Mimikyu | `docs/gdd.md:423`; `docs/sima-redesign.md:11`; sección 8 |
| 27-10-2026 | Decisiones del dueño sin cambio de texto: cómo se vuelve uno sombra (despacio en cada bajada, de golpe en la plaza la noche del Eclipse; C4), el sol no ha vuelto a salir y el tiempo se cuenta en inviernos (C6), el lago desagua al mar (C9), y C17 era una lectura equivocada. `sima.plea.hermit.2` queda como matiz abierto | Sección 2; sección 9; `docs/gdd.md:23`, `docs/gdd.md:422`, `docs/gdd.md:523` |
| 27-10-2026 | **Retcon** (decisión del dueño): Litwick es femenina (C5), cinco líneas de su Senda pasan a femenino; el Lago Negro es el lago helado de Piplup y Cubone pesca por un agujero (C7), cambiados `world.npc.keeper.1` y `world.npc.fisher.1`; el niño de la casa grande bajó ya de viejo (C8), cambiado `sima.plea.keeper.2`. Motivo: el mismo personaje o lugar tenía dos versiones | Sección 9 |
| 27-10-2026 | Los ocho vecinos: Abra (Refugio), Axew (Refugio), Zorua disfrazado de niño callado (Lago; Zoroark al cerrar su Senda), Piplup (embarcadero) y Shinx (cráter) se suman a Cubone, Litwick y Mimikyu; los ocho dicen otras líneas al cerrar el capítulo I de su Senda. Motivo: «las Sendas son heridas de los vecinos» valía solo para tres | Sección 4; `src/town/residents.ts`; `docs/gdd.md:423` |
| 27-10-2026 | M7 cerrado (dueño): Pikachu no estaba en la plaza la noche del Eclipse; bajó después a buscar a sus amigos y no volvió, y su sombra se sienta en el columpio. Sin cambio de texto | Sección 8 |
| 27-10-2026 | Respuestas del dueño a los misterios que faltaban, sin cambio de texto: M3 (el reverso del mundo, el lado de Giratina), M4 (una puerta por guardián; Nihilego vino con Necrozma), M6 (Ultra Megalópolis), M7 (Pikachu, provisional: choca con `sima.plea.gacha.2`), M11 (la Caminante de las once vueltas), M12 (tú, con lo que dejan Decidueye y Aegislash) | Sección 8; auditoría, punto 3 |
| 27-10-2026 | Respuestas del dueño sin cambio de texto: la voz es tu sombra (M1) y por eso los nativos no la tienen (M10); el Eclipse es Necrozma delante del sol, la Sima es su herida y su fondo el otro cielo, el cristal es un trozo suyo (M2, M5, M9; C18 resuelta); las cápsulas de Mimikyu son presentaciones (regla del mundo). Nuevas ideas de diseño D11-D13 (arco legendario, Lunala, regla para legendarios) | Sección 2; sección 8; sección 10 |
| 27-10-2026 | Léxico fijado (decisión del dueño, C11): «La sombra es tuya, el eco es de la Sima». Sombra = lo que queda de alguien vivo; eco = lo que la Sima guarda de algo que bajó. Sin cambio de texto | Sección 2; sección 7; sección 9 |
| 27-10-2026 | C20 pasa a misterio (M8) con respuesta interna del dueño: la manada que perdió Gastly es la de Zorua; la niebla blanca se los quedó y son sombras con caras ajenas; la marca que apunta a casa es de la madre de Zorua. Sin cambio de texto | Sección 8; sección 9 |
| 27-10-2026 | Arreglos sin decisión: «Sima» sin traducir en inglés (C10), eco de Trevenant explicado en el GDD (C12), clave muerta y «Próximamente» fuera (C13), tabla de retos al día (C14), comentarios de Zorua y Cubone (C15, C16), texto neutro si falta la mazmorra (C19). Motivo: coherencia | Sección 9 |
| 30-12-2026 | Osario Helado (0.19.0): Mightyena es el primer nombre de las súplicas que vuelve; los que dormían la noche del Eclipse siguen bajo el hielo, y Froslass los arropa. Los biomas de la Sima se reparten por semilla; las etapas de la caída siguen atadas a la profundidad | Sección 3; sección 4; `odd/tasks/frozen-ossuary.md` |
