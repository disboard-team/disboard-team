# Disboard Team — Guía de unificación de estilos

Guía de desarrollo para unificar los estilos SCSS de la web. Parte del análisis de los parciales actuales y del lienzo de diseño: https://claude.ai/artifact/3SwEennVsZ3fDHC14JSV3G

**Estado de aplicación (30-11-2026):** fases 0 a 6 aplicadas en SCSS y plantillas. Se centralizaron tokens, paneles, estadísticas, gráficas, listas, resultados, tags, botones, filtros, cabeceras y avatares. Se retiraron los parciales de alias de color y se normalizaron los breakpoints del área de contenido. El alias tipográfico que necesita la cabecera y el footer se conserva porque ambos quedan fuera de alcance. La revisión visual con capturas y la compilación quedan pendientes: `agent-browser` no está instalado en este entorno y no se ejecutaron pruebas ni build.

## 1. Alcance

**Dentro:** tokens, paneles, métricas, gráficas, listas, estados de resultado, botones pequeños, filtros, cabeceras de sección, escala tipográfica y todas las páginas de contenido: inicio, wars, jugadores, detalle de jugador, equipo/about y 404.

**Fuera (no se toca):** `layout/_header.scss`, `layout/_footer.scss`, `components/_socialNav.scss`, `components/_backToTop.scss` y el menú móvil. En `layout/_navigation.scss` solo se actualizaron el panel de filtros y los estilos de sus botones; el menú se mantiene como está.

## 2. Diagnóstico

| Problema | Dato actual |
| --- | --- |
| Fondo de panel repetido | 13 variantes de degradado/superficie antes de la migración |
| Colores escritos a mano | 53 `rgba(191,19,117,…)`, 102 `rgba(255,255,255,…)` y 43 hex |
| Bordes | 35 bordes con 7 opacidades de blanco distintas |
| Verde de victoria | 3 distintos: `#4ade80`, `#61d7a8` y `rgba(25,145,104,…)` |
| Rosa de texto | 4 variantes: `#f39acb`, `#f472b6`, `#e62092`, `#f28abf` |
| Tamaños de fuente | 18 tamaños entre 0,65 y 1,625 rem |
| `!important` | 12 usos |
| Componentes duplicados | 5 pares entre `_playerProfile` y `_teamDashboard` |
| Botón pequeño | 3 implementaciones: `.text-btn a`, `.team-mkc-link`, `.war-table-btn` |
| Breakpoints | 8 valores: 420, 550, 600, 640, 767, 960, 991, 1000 |

Estas cifras son el diagnóstico previo a la migración. No representan el estado actual.

## 3. Principios

1. Un valor, un token: ningún color, borde ni tamaño de fuente literal fuera de `_tokens.scss` en los estilos dentro de alcance.
2. Un componente, un nombre: lo que se parece se escribe una sola vez.
3. El estado se comunica con color y con texto (V/D/E), nunca solo con color.
4. Sin `!important`: se resuelve con especificidad y orden.
5. El layout de página controla distribución y anchos; los componentes compartidos controlan color, tipografía y estados.

## 4. Tokens

`base/_tokens.scss` es la única fuente de colores, escala tipográfica, espaciado y breakpoints. `base/_color.scss` se retiró. `base/_typography.scss` conserva solo `$title-font` y `$japanese-font` como alias para el header y el footer protegidos.

```scss
// Marca
$primary: #bf1375;        // botones y fondos de acento
$primary-light: #e62092;  // bordes, iconos, series
$primary-glow: rgba($primary, .45);
$accent-cyan: #00d2ff;    // victoria
$accent-gold: #ffc107;    // MVP y destacado
$accent-text: #ff8ac8;    // único rosa para texto y derrota (AA sobre panel)
$draw: #94a3b8;           // empate

// Superficies
$bg: #0a0b12;
$panel-from: #161926;
$panel-to: #0d0f18;
$panel-bg: linear-gradient(135deg, $panel-from, $panel-to);
$avatar-bg: #0b0d14;

// Líneas y texto: solo estos niveles
$line-faint: rgba(255, 255, 255, .06);   // separadores internos
$line: rgba(255, 255, 255, .09);         // borde de panel
$line-strong: rgba(255, 255, 255, .16);  // ejes, inputs, botones
$text: #fff;
$text-2: rgba(255, 255, 255, .85);
$text-muted: rgba(255, 255, 255, .62);   // mínimo permitido
$surface-overlay: rgba($bg, .75);
$overlay-soft: rgba(0, 0, 0, .35);
$overlay-medium: rgba(0, 0, 0, .6);
$overlay-strong: rgba(0, 0, 0, .78);

// Tipografía
$font-title: 'PT Serif', serif;
$font-body: 'Raleway Variable', 'Raleway', sans-serif;
$font-japanese: 'Hiragino Sans', 'Hiragino Kaku Gothic ProN', Meiryo, Osaka, 'MS PGothic', sans-serif;
$font-num: monospace;                    // solo cifras
$fs-xs: .75rem;     // 12
$fs-sm: .8125rem;   // 13
$fs-md: .875rem;    // 14
$fs-base: 1rem;     // 16
$fs-lg: 1.25rem;    // 20
$fs-xl: 1.75rem;    // 28

// Espaciado y breakpoints
$sp-1: 4px; $sp-2: 8px; $sp-3: 12px; $sp-4: 16px; $sp-5: 24px; $sp-6: 32px;
$bp-sm: 640px; $bp-md: 768px; $bp-lg: 1000px;
```

## 5. Mixins

Archivo nuevo `base/_mixins.scss`.

```scss
@mixin panel($pad: 18px) {
  background: $panel-bg;
  border: 1px solid $line;
  border-radius: 0;
  padding: $pad;
  min-width: 0;
}

@mixin panel-hover {
  transition: transform .25s ease, border-color .25s ease, box-shadow .25s ease;
  &:hover {
    transform: translateY(-2px);
    border-color: rgba($primary, .55);
    box-shadow: 0 8px 24px rgba(0, 0, 0, .5);
  }
}

@mixin chip($c, $t: $c) {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 2px 8px;
  font: 700 #{$fs-xs}/1.4 $font-body;
  color: $t;
  border: 1px solid $c;
  background: rgba($c, .14);
}

@mixin section-heading {
  display: flex;
  align-items: flex-end;
  font-family: $font-title;
  h2, h3 { margin: 0; font-size: $fs-lg; font-weight: 400; letter-spacing: 2px; color: $text; }
  span { padding: 5px 15px; background: rgba($primary, .6); }
  &::after { content: ''; flex: 1; height: 1px; margin: 0 0 -3px 18px; background: rgba($primary, .6); }
}

@mixin btn-sm {
  display: inline-flex;
  align-items: center;
  gap: $sp-1;
  min-height: 44px;
  padding: 0 $sp-3;
  font-size: $fs-xs;
  color: $text;
  background: rgba(255, 255, 255, .06);
  border: 1px solid $line-strong;
  text-decoration: none;
  cursor: pointer;
  transition: background .2s ease, border-color .2s ease, box-shadow .2s ease;
  &:hover { background: $primary; border-color: $primary-light; box-shadow: 0 0 8px rgba($primary, .45); }
}

@mixin respond($bp, $min-width: false) {
  @if $min-width {
    @media (min-width: $bp) { @content; }
  } @else {
    @media (max-width: $bp - 1px) { @content; }
  }
}
```

## 6. Componentes unificados

| Componente nuevo | Sustituye a | Variantes |
| --- | --- | --- |
| `.panel` | `.team-dashboard-panel`, `.analytics-panel`, `.player-profile`, `.player-stats`, `.war-card`, `.player-card`, `.outer-team-list`, filtros, `.table-meta-container`, `.mandamiento-card` | `--profile`, `--stats`, `--analytics`, `--dashboard`, `--war`, `--interactive`, `--compact`, `--muted` |
| `.stat` con `__label`, `__value`, `__detail` | `.team-metric-card`, `.metric-card` y sus `dt`/`dd` | `--gold`, `--win` |
| `.bar-chart` con `__col`, `__bars`, `__bar--a`, `__bar--b`, `__label` | `.monthly-chart`, `.team-monthly-chart`, `.month-*`, `.team-month-*`, `.score-bar`, `.win-bar`, `.team-bar-*` | serie A magenta, serie B cian |
| `.legend` | `.chart-legend`, `.team-chart-legend` | — |
| `.chart-data` | `.chart-data`, `.team-chart-data`, `.table-scroll`, `.team-table-scroll` | — |
| `.stat-list` | `.compact-breakdown`, `.team-breakdown-list` | — |
| `.rival-list` y `.progress` | `.opponent-list`, `.opponent-row`, `.opponent-track`, `.team-rival-list` | — |
| `.rank-list` | `.team-ranking-panel li`, `.team-rank-number`, `.team-rank-copy` | — |
| `.result` | `.form-result` (`.form-v`, `.form-d`, `.form-e`), `.war-score` (`.win`, `.lose`, `.draw`), `.record-positive`, `.record-negative` | `--win`, `--loss`, `--draw` |
| `.tag` | `.war-tag`, `.war-tag-modality`, `.war-tag-type` | `--modality`, `--type` |
| `.btn` | `.text-btn a`, `.team-mkc-link`, `.war-table-btn` | `--sm` |
| `.tab` | `.btn-tab-filter` | `.is-active` |
| `.section-heading` | los `.heading` de `article`, `.team-dashboard`, `.player-stats`, `.player-analytics` y `.team-block` | — |
| `.avatar` | `.player-avatar-wrap`, `.player-role-badge`, `.team-logo-wrap` | `--lg`, `--sm`, badge `--leader` e `--imanity` |

Ejemplo de uso:

```scss
.panel { @include panel; &--interactive { @include panel-hover; } &--compact { padding: $sp-3; } }

.result {
  @include chip($draw);
  &--win { @include chip($accent-cyan); }
  &--loss { @include chip($primary-light, $accent-text); }
}

.btn--sm { @include btn-sm; }
```

En las plantillas, los paneles ahora usan `.panel` con modificadores (`.panel--profile`, `.panel--stats`, `.panel--analytics`, `.panel--dashboard`, `.panel--war`). Las clases funcionales antiguas se renombraron como `.member-card`, `.team-list`, `.filter-panel`, `.table-meta` y `.rule-card`.

## 7. Estados de resultado

| Estado | Borde y fondo | Texto | Etiqueta obligatoria |
| --- | --- | --- | --- |
| Victoria | `$accent-cyan` | `$accent-cyan` | V o Victoria |
| Derrota | `$primary-light` | `$accent-text` | D o Derrota |
| Empate | `$draw` | `$draw` | E o Empate |
| MVP | `$accent-gold` | `$accent-gold` | MVP |

Hoy la victoria usa 3 verdes y la derrota alterna entre rojo y rosa. Con esta tabla desaparecen `#4ade80`, `#61d7a8`, `#f87171`, `#f28abf`, `#f39acb` y `#f472b6`.

## 8. Estructura de archivos

```
styles/
  base/        _tokens.scss  _mixins.scss  _base.scss  _global.scss  _typography.scss
  components/  _panel.scss  _stat.scss  _bar-chart.scss  _lists.scss
               _result.scss  _tag.scss  _btn.scss  _tab.scss  _avatar.scss  _section-heading.scss
  layout/      header/footer protegidos; artículo, formularios y filtros usan tokens
```

Regla: los archivos de `pages/` solo contienen layout (grids, orden, anchos). Ningún color ni tamaño de fuente.

## 9. Plan de migración

Un PR por fase. Antes y después de cada una, capturas completas de `/`, `/wars`, `/players`, `/player/yiyo` y `/about`.

| Estado | Fase | Qué se hizo | Cambio visual |
| --- | --- | --- | --- |
| Aplicada | 0 | Se creó `_tokens.scss` y se sustituyeron literales en estilos dentro de alcance | Ninguno por sí sola |
| Aplicada | 1 | Se creó `_mixins.scss` y se unificó la base `.panel`, preservando variantes compactas | Mínimo |
| Aplicada | 2 | Se fusionaron métricas, gráficas, leyendas, tablas, listas y cabeceras; se renombraron clases en plantillas | Refactor y consistencia |
| Aplicada | 3 | Se normalizaron los resultados V/D/E; Victoria usa cian, derrota rosa y empate gris | Sí |
| Aplicada | 4 | `.btn` y `.tab` usan 44 px mínimos y foco visible; filtros son botones nativos | Sí |
| Aplicada | 5 | Se encajaron tamaños en la escala tipográfica de seis valores | Leve |
| Aplicada | 6 | Se retiró `_color.scss`, se limpiaron `!important` del alcance y se unificaron breakpoints | Ninguno esperado |

Las fases se aplicaron en una misma pasada con autorización para renombrar las clases de las plantillas. No se crearon commits.

## 10. Cambios visuales intencionados

- Victoria en cian y derrota en rosa claro como texto.
- Badge de rol Imanity en azul más oscuro (`#0369a1` a `#1d4ed8`) para que el texto blanco cumpla contraste AA.
- Botones y filtros con 44 px de alto mínimo.
- Texto secundario con opacidad mínima de 0,62 (hoy hay 0,45, 0,5, 0,52, 0,54, 0,55…).
- Tamaños de fuente encajados en la escala de 6 valores.

## 11. Criterios de aceptación

Comprobaciones desde la carpeta de estilos:

```
grep -rnE 'rgba[(] *[0-9]|#[0-9a-fA-F]{3,8}' . --include=*.scss | grep -v _tokens.scss | grep -v layout/ | grep -v socialNav | grep -v backToTop
grep -rn '!important' . --include=*.scss | grep -v layout/_header.scss | grep -v layout/_footer.scss
grep -rnE 'font-size: *[0-9.]+(rem|px)' . --include=*.scss | grep -v _tokens.scss | grep -v layout/ | grep -v socialNav | grep -v backToTop
```

- El primer comando no encuentra colores literales fuera de `_tokens.scss` en estilos dentro de alcance.
- El segundo no encuentra `!important` en estilos dentro de alcance. Se excluyen header y footer protegidos.
- El tercero no encuentra tamaños literales en declaraciones `font-size` fuera de `_tokens.scss`.
- Cada breakpoint de contenido usa `respond($bp-sm | $bp-md | $bp-lg)`; la variante desktop admite `respond($bp-md, true)`.
- Texto con contraste mínimo 4,5:1 sobre el panel.
- Ninguna clase antigua de la tabla de la sección 6 aparece en `src/`.
- Header, footer, navegación social y volver arriba quedaron fuera de los cambios.
- Capturas y comparación visual aún pendientes; no se pudo iniciar `agent-browser` en este entorno.

## 12. Prompt para Claude Code

```
Contexto: web disboard-team con SCSS en parciales (base, layout, components).
Mantén la unificación descrita en «Disboard Team — Guía de unificación de estilos».

Reglas:
- No toques header, footer, socialNav, backToTop ni el menú móvil.
- No modifiques header, footer, navegación social, volver arriba ni el menú móvil.
- Mantén los tokens como fuente única de color y tipografía.
- Conserva V/D/E como etiqueta textual además del color.
- Mantén los botones y filtros con 44 px de alto mínimo y foco visible.
- Antes de cerrar una futura revisión visual, compara /, /wars, /players, /player/yiyo y /about.
- Aplica los criterios de la sección 11 sin alterar los componentes protegidos.

Las fases de unificación ya están aplicadas.
```

## 13. Decisiones pendientes

1. **Cian para victoria:** aplicado mediante `$accent-cyan`.
2. **Series de gráficas:** magenta/cian se mantienen como paleta categórica con leyenda; los estados V/D/E se distinguen con texto y color.
3. **Renombrado de clases:** aprobado y aplicado en las plantillas.
4. **Fondo ilustrado:** se mantiene; los paneles usan el degradado común.
