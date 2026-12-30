// Dónde vive cada cosa. Con IGUI_CASA se puede llevar el taller a otra carpeta.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = path.resolve(fileURLToPath(new URL('../../', import.meta.url)));
export const VERSION = JSON.parse(fs.readFileSync(path.join(RAIZ, 'package.json'), 'utf8')).version;
export const ESTUDIO = process.env.IGUI_WEB ? path.resolve(process.env.IGUI_WEB) : path.join(RAIZ, 'studio');
export const PUERTO = Number(process.env.IGUI_PUERTO) || 4747;

export function homeAt(dir = process.env.IGUI_CASA || RAIZ) {
  const at = path.resolve(dir), creaciones = path.join(at, 'creaciones'), datos = path.join(at, 'datos');
  return { dir: at, creaciones, papelera: path.join(creaciones, '.papelera'), datos, actividad: path.join(datos, 'actividad'), miniaturas: path.join(datos, 'miniaturas') };
}
