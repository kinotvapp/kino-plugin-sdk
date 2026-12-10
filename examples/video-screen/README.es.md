# Pantalla con video: el nodo `video`

[English](README.md)

Una pantalla de plugin (apiVersion 36) con el reproductor incrustado de Kino arriba y los canales del propio plugin en una lista debajo.
Tocar una fila cambia `state.channel`; al redibujar, el mismo nodo `video` (misma `key`) trae otro `source: { channel }` y Kino cambia la imagen.

- Un solo `video` por pantalla, con `key`; no se dibuja en ventanas emergentes ni en el panel del reproductor.
- Conserva el nodo y su `key` en el árbol horizontal: el teléfono girado pasa a pantalla completa mientras el video abre o se reproduce, y
  OK en la TV lleva el video enfocado a pantalla completa, sin recargar.
- Los canales con DRM, `clockLive`, los que necesitan a la persona y los de 18+ con 18+ desbloqueado muestran "solo en el reproductor
  completo"; con 18+ bloqueado, un canal de 18+ muestra el aviso de bloqueo de 18+.
- Los canales y direcciones son de ejemplo: usa los tuyos.
