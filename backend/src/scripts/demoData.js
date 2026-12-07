// Datos de demostración. Los establecimientos son librerías reales de Huauchinango, Puebla, con los
// datos de directorios que reproducen el DENUE del INEGI (clase SCIAN 465312), consultados el
// 07/12/2026. Solo la Librería Diamante tiene horario publicado (Waze); el de las demás es una
// estimación igual a ese (marcada «estimado»). El inventario que se les asigna es
// ilustrativo, no el real de cada librería.
// Los ISBN son de ediciones reales en español, comprobados en Open Library, y la editorial es la
// de esa edición. El año es el de la obra original.
import { CATALOG_BOOKS, CATALOG_STORE_BOOKS } from './demoCatalog.js';
import { COMICS_MANGA_BOOKS, COMICS_MANGA_STORE_BOOKS } from './demoComicsManga.js';
import { EXTRA_BOOKS, EXTRA_STORE_BOOKS } from './demoCatalogExtra.js';
import { CATALOG_SYNOPSES } from './demoSynopses.js';
import { COMICS_MANGA_SYNOPSES } from './demoSynopsesComicsManga.js';
import { EXTRA_SYNOPSES } from './demoSynopsesExtra.js';

export const DEMO_STORES = [
  {
    name: 'Librería Diamante',
    address: 'Miguel Hidalgo 6, Col. Centro, 73160 Huauchinango, Puebla',
    opening_hours: 'L–S 9:00–18:00; D cerrado',
    phone: '776 762 4792',
  },
  {
    name: 'Librería Guadalupana',
    address: 'Santos Degollado 51, Col. Centro, 73160 Huauchinango, Puebla',
    opening_hours: 'L–S 9:00–18:00; D cerrado (estimado)',
    phone: '776 762 2334',
  },
  {
    name: 'Librería Cristiana La Vid Verdadera',
    address: '20 de Noviembre 34, Col. Centro, 73160 Huauchinango, Puebla',
    opening_hours: 'L–S 9:00–18:00; D cerrado (estimado)',
    phone: '776 762 5541',
  },
  {
    name: 'Librería Keirodan',
    address: 'Leona Vicario 54, Col. Centro, 73160 Huauchinango, Puebla',
    opening_hours: 'L–S 9:00–18:00; D cerrado (estimado)',
    phone: '776 762 0466',
  },
];

// genre: slug de scripts/genres.js. price_cents: precio de referencia en céntimos.
const BOOKS = [
  ...CATALOG_BOOKS,
  ...COMICS_MANGA_BOOKS,
  ...EXTRA_BOOKS,
  {
    title: 'Cien años de soledad',
    author: 'Gabriel García Márquez',
    genre: 'novela',
    isbn: '9780307474728',
    price_cents: 32900,
    publisher: 'Vintage Español',
    publication_year: 1967,
    description: 'La historia de la familia Buendía en el pueblo de Macondo.',
  },
  {
    title: 'Pedro Páramo',
    author: 'Juan Rulfo',
    genre: 'novela',
    isbn: '9788437604183',
    price_cents: 21900,
    publisher: 'Cátedra',
    publication_year: 1955,
  },
  {
    title: 'El llano en llamas',
    author: 'Juan Rulfo',
    genre: 'novela',
    isbn: '9788437605128',
    price_cents: 19900,
    publisher: 'Cátedra',
    publication_year: 1953,
  },
  {
    title: 'Como agua para chocolate',
    author: 'Laura Esquivel',
    genre: 'romantica',
    isbn: '9780385721233',
    price_cents: 27900,
    publisher: 'Anchor',
    publication_year: 1989,
  },
  {
    title: 'Don Quijote de la Mancha',
    author: 'Miguel de Cervantes',
    genre: 'novela',
    isbn: '9786071653031',
    price_cents: 45900,
    publisher: 'Fondo de Cultura Económica',
    publication_year: 1605,
  },
  {
    title: 'El principito',
    author: 'Antoine de Saint-Exupéry',
    genre: 'infantil',
    isbn: '9788498381498',
    price_cents: 18900,
    publisher: 'Salamandra',
    publication_year: 1943,
  },
  {
    title: 'Ficciones',
    author: 'Jorge Luis Borges',
    genre: 'fantasia',
    isbn: '9788499089508',
    price_cents: 24900,
    publisher: 'Debolsillo',
    publication_year: 1944,
  },
  {
    title: 'Rayuela',
    author: 'Julio Cortázar',
    genre: 'novela',
    isbn: '9788437604572',
    price_cents: 29900,
    publisher: 'Cátedra',
    publication_year: 1963,
  },
  {
    title: 'El laberinto de la soledad',
    author: 'Octavio Paz',
    genre: 'ensayo',
    isbn: '9789681659707',
    price_cents: 22900,
    publisher: 'Fondo de Cultura Económica',
    publication_year: 1950,
  },
  {
    title: 'La sombra del viento',
    author: 'Carlos Ruiz Zafón',
    genre: 'misterio-y-suspense',
    isbn: '9788408163435',
    price_cents: 34900,
    publisher: 'Planeta',
    publication_year: 2001,
  },
  {
    title: 'La casa de los espíritus',
    author: 'Isabel Allende',
    genre: 'novela',
    isbn: '9788466360081',
    price_cents: 31900,
    publisher: 'Debolsillo',
    publication_year: 1982,
  },
  // Sin puntos de venta: sirve para probar el aviso de "no disponible".
  {
    title: 'Los de abajo',
    author: 'Mariano Azuela',
    genre: 'novela-historica',
    isbn: '9786073121040',
    price_cents: 15900,
    publisher: 'Penguin Books',
    publication_year: 1915,
  },
];

const SYNOPSES = { ...CATALOG_SYNOPSES, ...COMICS_MANGA_SYNOPSES, ...EXTRA_SYNOPSES };

// La sinopsis va en `description`; la que esté escrita arriba tiene prioridad.
export const DEMO_BOOKS = BOOKS.map((book) => ({
  ...book,
  description: book.description ?? SYNOPSES[book.isbn],
}));

// [índice de tienda, ISBN, stock, precio propio en céntimos o null].
export const DEMO_STORE_BOOKS = [
  ...CATALOG_STORE_BOOKS,
  ...COMICS_MANGA_STORE_BOOKS,
  ...EXTRA_STORE_BOOKS,
  [0, '9780307474728', 5, 29900],
  [1, '9780307474728', 2, null],
  [2, '9780307474728', 0, null], // agotado
  [0, '9788437604183', 4, null],
  [3, '9788437604183', 1, 20900],
  [0, '9788437605128', 3, null],
  [1, '9780385721233', 6, null],
  [3, '9780385721233', 2, 25900],
  [0, '9786071653031', 1, null],
  [1, '9788498381498', 10, 16900],
  [2, '9788498381498', 4, null],
  [3, '9788499089508', 2, null],
  [0, '9788437604572', 2, null],
  [2, '9789681659707', 3, null],
  [3, '9788408163435', 5, null],
  [1, '9788466360081', 3, 29900],
];
