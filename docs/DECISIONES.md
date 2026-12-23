# Decisiones

## Probar lo publicado, no el código

Cada aplicación ya tiene pruebas en su repositorio. Lo que nadie revisaba es lo que recibe quien abre el enlace: el archivo que no subió, la política que bloquea algo, el teléfono. Por eso Ronda no importa código de las aplicaciones y solo conoce su dirección.

El costo es que depende de la red y de lo que se publique ese día. Pasó el primer día: escribí «34 de 35 sellos válidos» en la prueba de Folio y esa misma noche Folio publicó un ejemplo más. La prueba ahora cuenta los archivos que ella misma sube.

## Los resultados esperados no se copian de la pantalla

Si copio el número que muestra la aplicación, la prueba solo dice que no ha cambiado, no que esté bien. El pago de un crédito sale de su fórmula, el aguinaldo de contar los días, y las páginas de un PDF de leer el archivo descargado.

## Una lista de pendientes que solo se encoge

Con 15 aplicaciones con problemas había tres salidas: dejar la ronda en rojo hasta arreglarlas, bajar el nivel de exigencia o anotar lo conocido. En rojo permanente se deja de mirar; bajando el nivel no se nota lo nuevo. Se anota por aplicación y por regla, y la ronda falla cuando un problema de la lista ya no aparece, para que nadie olvide quitarlo.

Eso último solo se comprueba en una ronda completa: hay problemas que solo existen en el teléfono.

Límite: si una aplicación ya tiene anotado «poco contraste», otro texto con poco contraste en esa misma aplicación no hace fallar la ronda. Sí aparece en el informe.

## Todos los hallazgos, no el primero

Las revisiones juntan todo y fallan al final. Parar en el primer problema obligaría a una ronda por cada arreglo.

## Sabotajes en el navegador

Para saber si una revisión sirve hay que verla fallar. Playwright puede cambiar una respuesta antes de que llegue a la página, así que se descompone una aplicación sana sin tener una copia ni tocar la publicada. En los recorridos se comprueba además que el sabotaje haya cambiado algo: si la aplicación se compila distinto y el texto buscado ya no existe, la prueba lo dice en vez de pasar por error.

## Sin comparar fotos

Comparar capturas píxel por píxel avisa de cada cambio de letra o de versión del navegador. Con 30 aplicaciones que cambian seguido, serían avisos que se aprenden a ignorar. Las fotos se guardan en el informe para verlas.

## El peso, con margen

Cada aplicación tiene su límite, más o menos un tercio arriba de lo que medía. Uno general no sirve: Llave carga Python completo (5.5 MB o más) y Tasa cabe en 91 KB.
