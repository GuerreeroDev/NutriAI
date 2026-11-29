/**
 * Medidas de la barra de pestañas flotante.
 */
export const Layout = {
  tabBar: {
    height: 64,
    /** Separación de la cápsula con los bordes laterales de la pantalla. */
    sideMargin: 16,
    /** Separación mínima de la cápsula con el borde inferior. */
    minBottomMargin: 12,
    /** Aire entre el final del contenido y la cápsula. */
    contentGap: 20,
  },
};

/** Distancia entre el borde inferior de la pantalla y la cápsula. */
export function tabBarBottomOffset(insetBottom: number) {
  return Math.max(insetBottom - 8, Layout.tabBar.minBottomMargin);
}
