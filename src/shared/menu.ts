export type MenuItem = {
  id: string;
  nombre: string;
  precio: number;
  descripcion?: string;
  precioTexto?: string;
  /** Subgrupo dentro de una categoría (por ejemplo, las bebidas). */
  grupo?: string;
};

export type MenuCategoria = {
  id: string;
  nombre: string;
  items: MenuItem[];
};

export const MENU: MenuCategoria[] = [
  {
    id: "clasicas",
    nombre: "Hamburguesas clásicas",
    items: [
      {
        id: "clasica",
        nombre: "La Clásica",
        precio: 18000,
        descripcion:
          "Pan brioche, vegetales frescos, 130 g de carne de novillo madurada o pechuga de pollo, queso mozzarella, reducción de cebolla y salsa ahumada de la casa.",
      },
      {
        id: "doble-mixta",
        nombre: "La Doble o Mixta",
        precio: 25000,
        descripcion:
          "Pan brioche, vegetales frescos, doble proteína a elección (carne de novillo, pollo o mixta), queso cheddar, queso mozzarella, reducción de cebolla y salsa ahumada de la casa.",
      },
      {
        id: "bacon-deluxe",
        nombre: "Bacon Deluxe",
        precio: 22000,
        descripcion:
          "Pan brioche, 130 g de carne de novillo madurada, pepinillos agridulces, queso cheddar, tocineta crujiente y salsa ahumada de la casa.",
      },
    ],
  },
  {
    id: "autor",
    nombre: "Hamburguesas de autor",
    items: [
      {
        id: "royal",
        nombre: "Royal",
        precio: 24000,
        descripcion:
          "Pan brioche, 130 g de carne de novillo madurada, queso Philadelphia, miel picante, tocineta crujiente y crema de chimichurri.",
      },
      {
        id: "tentacion",
        nombre: "Tentación",
        precio: 20000,
        descripcion:
          "Pan brioche, 130 g de carne de novillo madurada, queso cheddar, queso costeño asado, reducción de cebolla y salsa ahumada de la casa.",
      },
      {
        id: "morgan",
        nombre: "Morgan",
        precio: 28000,
        descripcion:
          "Pan brioche, 130 g de carne de novillo madurada, queso cheddar, costilla de cerdo desmechada, aros de cebolla, crema de chimichurri y vegetales frescos.",
      },
      {
        id: "milanesa",
        nombre: "Milanesa",
        precio: 24000,
        descripcion:
          "Pan brioche, queso costeño apanado, pechuga de pollo apanada y bañada en miel de naranja, aros de cebolla y crema de chimichurri.",
      },
      {
        id: "encanto-cremoso",
        nombre: "Encanto Cremoso",
        precio: 23000,
        descripcion:
          "Pan brioche, dip de tocineta, 130 g de carne de novillo madurada, queso mozzarella y salchichón cervecero en reducción agridulce.",
      },
      {
        id: "costena",
        nombre: "Costeña",
        precio: 29000,
        descripcion:
          "Pan brioche, butifarra artesanal, 130 g de carne de novillo madurada, queso costeño rallado, tajada de plátano maduro, chicharrón crujiente, vegetales frescos y salsa ahumada de la casa.",
      },
      {
        id: "triple-tentacion",
        nombre: "Triple Tentación",
        precio: 44000,
        descripcion:
          "Pan brioche, 400 g de carne de novillo madurada, doble porción de queso cheddar, queso mozzarella, tajada de plátano maduro, tocineta premium, queso costeño asado y salsa ahumada de la casa.",
      },
    ],
  },
  {
    id: "salchipapas",
    nombre: "Salchipapas",
    items: [
      {
        id: "salchipapa-clasica",
        nombre: "Clásica",
        precio: 16000,
        descripcion:
          "Papas a la francesa, salchicha premium, queso costeño, papa chongo y salsa premium de la casa.",
      },
      {
        id: "salchipapa-tentacion",
        nombre: "Tentación",
        precio: 23000,
        descripcion:
          "Papas a la francesa, salchicha americana en reducción agridulce, queso costeño, cebolla crispy y salsa premium de la casa.",
      },
      {
        id: "choripapa",
        nombre: "Choripapa",
        precio: 25000,
        descripcion:
          "Papas a la francesa, chorizo artesanal de la casa, papa chongo, plátano maduro frito, queso gratinado y salsa premium de la casa.",
      },
      {
        id: "americana-pollo",
        nombre: "Americana con Pollo",
        precio: 26000,
        descripcion:
          "Papas a la francesa, salchicha americana, pechuga de pollo al carbón, queso costeño, papa chongo, plátano maduro frito y salsa premium de la casa.",
      },
      {
        id: "salchiburguer",
        nombre: "Salchiburguer",
        precio: 30000,
        descripcion:
          "Papas a la francesa, carne de novillo madurada, salchicha premium, queso gratinado, plátano maduro frito, queso costeño frito y salsa premium de la casa.",
      },
      {
        id: "salchipapa-mixta",
        nombre: "Mixta (2 personas)",
        precio: 34000,
        descripcion:
          "Papas a la francesa, salchicha premium, bondiola de cerdo al carbón, pechuga de pollo al carbón, queso costeño, cebolla crispy, plátano maduro frito y salsa premium de la casa.",
      },
      {
        id: "salchipapa-mixta-4",
        nombre: "Mixta (4 personas)",
        precio: 60000,
        descripcion:
          "Papas a la francesa, salchicha premium, bondiola de cerdo al carbón, pechuga de pollo al carbón, queso costeño, cebolla crispy, plátano maduro frito y salsa premium de la casa.",
      },
    ],
  },
  {
    id: "cortes",
    nombre: "Cortes de res",
    items: [
      {
        id: "carne-carbon",
        nombre: "Carne Asada",
        precio: 30000,
        descripcion:
          "350 g de carne de novillo madurada, acompañada de papas a la francesa o papas casco, ensalada de vegetales frescos, chimichurri de la casa y salsa de ajo de la casa.",
      },
      {
        id: "churrasco",
        nombre: "Churrasco",
        precio: 40000,
        descripcion:
          "350 g de lomo ancho madurado, cortado en mariposa, acompañada de papas a la francesa o papas casco, ensalada de vegetales frescos, chimichurri de la casa y salsa de ajo de la casa.",
      },
      {
        id: "punta-anca",
        nombre: "Punta de Anca",
        precio: 40000,
        descripcion:
          "350 g de punta de anca madurada, acompañada de papas a la francesa o papas casco, ensalada de vegetales frescos, chimichurri de la casa y salsa de ajo de la casa.",
      },
    ],
  },
  {
    id: "pollo-cerdo",
    nombre: "Pollo y cerdo",
    items: [
      {
        id: "pechuga-carbon",
        nombre: "Pechuga Asada",
        precio: 28000,
        descripcion:
          "350 g de pechuga de pollo al carbón, acompañada de papas a la francesa o papas casco, ensalada de vegetales frescos, chimichurri de la casa y salsa de ajo de la casa.",
      },
      {
        id: "pechuga-gratinada",
        nombre: "Pechuga Gratinada",
        precio: 32000,
        descripcion: "300 g de pechuga de pollo bañada en salsa bechamel y gratinada.",
      },
      {
        id: "pechuga-hawaiana",
        nombre: "Pechuga Hawaiana",
        precio: 34000,
        descripcion:
          "300 g de pechuga de pollo con jamón y piña, cubierta con queso mozzarella gratinado.",
      },
      {
        id: "cerdo-carbon",
        nombre: "Cerdo Asado",
        precio: 28000,
        descripcion: "300 g de carne magra de cerdo preparada al carbón.",
      },
      {
        id: "cerdo-agridulce",
        nombre: "Cerdo Agridulce",
        precio: 30000,
        descripcion: "300 g de carne de cerdo asada al carbón y bañada en salsa agridulce.",
      },
      {
        id: "costillas-bbq",
        nombre: "Costillas BBQ",
        precio: 40000,
        descripcion: "350 g de costillas de cerdo ahumadas y bañadas en salsa BBQ de la casa.",
      },
      {
        id: "noche-chicharronada",
        nombre: "Noche Chicharronada",
        precio: 28000,
        descripcion:
          "300 g de panceta de cerdo preparada en chicharrón crujiente, acompañada de bollo limpio o patacón y suero costeño.",
      },
    ],
  },
  {
    id: "infantil",
    nombre: "Menú infantil",
    items: [
      {
        id: "tenders-pollo",
        nombre: "Tenders de Pollo",
        precio: 25000,
        descripcion:
          "250 g de pollo preparado en tiras apanadas y crujientes, acompañadas de papas a la francesa y salsa de la casa. Incluye bebida.",
      },
      {
        id: "mini-burguer",
        nombre: "Mini Burguer",
        precio: 21000,
        descripcion:
          "Pan brioche, carne de novillo madurada, queso cheddar, tocineta y salsa ahumada de la casa, acompañada de papas a la francesa. Incluye bebida.",
      },
      {
        id: "mini-perro",
        nombre: "Mini Perro",
        precio: 16000,
        descripcion:
          "Pan brioche, salchicha ranchera, queso mozzarella, papa chongo y salsa de la casa, acompañado de papas a la francesa. Incluye bebida.",
      },
    ],
  },
  {
    id: "bebidas",
    nombre: "Bebidas",
    items: [
      {
        id: "jugo-amarillo",
        nombre: "Jugo amarillo de la casa",
        precio: 8000,
        grupo: "Jugos",
      },
      { id: "jugo-maracuya", nombre: "Jugo de maracuyá", precio: 6000, grupo: "Jugos" },
      { id: "jugo-fresa", nombre: "Jugo de fresa", precio: 8000, grupo: "Jugos" },
      { id: "jugo-mora", nombre: "Jugo de mora", precio: 8000, grupo: "Jugos" },

      { id: "michelada-amarillos", nombre: "Frutos amarillos", precio: 11000, grupo: "Micheladas" },
      { id: "michelada-rojos", nombre: "Frutos rojos", precio: 11000, grupo: "Micheladas" },
      { id: "michelada-verdes", nombre: "Frutos verdes", precio: 11000, grupo: "Micheladas" },
      { id: "michelada-tamarindo", nombre: "Tamarindo", precio: 12000, grupo: "Micheladas" },
      { id: "michelada-panela", nombre: "Panela con limón", precio: 12000, grupo: "Micheladas" },

      { id: "limonada-natural", nombre: "Limonada natural", precio: 5000, grupo: "Limonadas" },
      { id: "limonada-hierbabuena", nombre: "Hierbabuena", precio: 8000, grupo: "Limonadas" },
      { id: "limonada-cerezada", nombre: "Cerezada", precio: 8000, grupo: "Limonadas" },
      { id: "limonada-coco", nombre: "De coco", precio: 10000, grupo: "Limonadas" },

      { id: "coctel-coco-loco", nombre: "Coco loco", precio: 22000, grupo: "Cócteles" },
      { id: "coctel-margarita", nombre: "Margarita", precio: 18000, grupo: "Cócteles" },
      { id: "coctel-mojito", nombre: "Mojito", precio: 16000, grupo: "Cócteles" },
      { id: "coctel-pina-colada", nombre: "Piña colada", precio: 20000, grupo: "Cócteles" },

      {
        id: "gaseosa-coca",
        nombre: "Coca-Cola personal",
        precio: 4000,
        grupo: "Gaseosas y personales",
      },
      {
        id: "gaseosa-coca-zero",
        nombre: "Coca-Cola Zero",
        precio: 4000,
        grupo: "Gaseosas y personales",
      },
      { id: "gaseosa-kola", nombre: "Kola Román", precio: 4000, grupo: "Gaseosas y personales" },
      { id: "gaseosa-quatro", nombre: "Quatro", precio: 4000, grupo: "Gaseosas y personales" },
      { id: "gaseosa-hit", nombre: "Jugo Hit", precio: 4000, grupo: "Gaseosas y personales" },
      {
        id: "agua-embotellada",
        nombre: "Agua embotellada",
        precio: 3000,
        grupo: "Gaseosas y personales",
      },
      { id: "gaseosa-ginger", nombre: "Ginger", precio: 4000, grupo: "Gaseosas y personales" },
      { id: "gaseosa-sprite", nombre: "Sprite", precio: 4000, grupo: "Gaseosas y personales" },

      { id: "litro-quatro", nombre: "Quatro", precio: 9000, grupo: "Bebidas 1,5 L" },
      { id: "litro-coca-zero", nombre: "Coca-Cola Zero", precio: 10000, grupo: "Bebidas 1,5 L" },
      { id: "litro-coca", nombre: "Coca-Cola Original", precio: 10000, grupo: "Bebidas 1,5 L" },
    ],
  },
  {
    id: "adicionales",
    nombre: "Adicionales",
    items: [],
  },
];

export const MENU_INDEX: Map<string, { categoria: string; item: MenuItem }> = new Map(
  MENU.flatMap((categoria) =>
    categoria.items.map((item) => [item.id, { categoria: categoria.nombre, item }] as const),
  ),
);

export function formatCOP(value: number) {
  return `$${value.toLocaleString("es-CO")}`;
}
