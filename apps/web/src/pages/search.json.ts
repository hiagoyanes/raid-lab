import { POKEMON_LIST, MOVES_MAP } from '@raid-lab/engine';
import { localizeMoveName, localizePokemonName, TYPE_NAMES } from '@raid-lab/i18n';
import snapshot from '@raid-lab/data/live-events.json';
import { buildStudioBossOptions } from '../components/weekly/studioBosses';
export function GET() {
  const moves = Object.values(MOVES_MAP),
    index = new Map(moves.map((m, i) => [m.id, i]));
  return Response.json({
    moves: moves.map((m) => m.name + ' ' + localizeMoveName(m.id, m.name, 'pt')),
    bosses: buildStudioBossOptions(snapshot, 'en').map((b) => [b.name, 'boss/' + b.kind + '-' + b.id]),
    dex: POKEMON_LIST.filter((p) => p.released).map((p) => [
      p.id,
      p.name,
      localizePokemonName(p.name, 'pt'),
      p.types.map((t) => t + ' ' + TYPE_NAMES.pt[t]).join(' '),
      [...p.quick, ...p.charged].map((id) => index.get(id)),
    ]),
  });
}
