// Sinopsis de los libros de demoCatalogExtra.js. Como las demás, son textos breves escritos para
// Bookia, no copias de contracubiertas. ISBN → sinopsis, repartidas en varios archivos.
import { EXTRA_SYNOPSES_1 } from './demoSynopsesExtra1.js';
import { EXTRA_SYNOPSES_2 } from './demoSynopsesExtra2.js';
import { EXTRA_SYNOPSES_3 } from './demoSynopsesExtra3.js';
import { EXTRA_SYNOPSES_4 } from './demoSynopsesExtra4.js';

export const EXTRA_SYNOPSES = {
  ...EXTRA_SYNOPSES_1,
  ...EXTRA_SYNOPSES_2,
  ...EXTRA_SYNOPSES_3,
  ...EXTRA_SYNOPSES_4,
};
