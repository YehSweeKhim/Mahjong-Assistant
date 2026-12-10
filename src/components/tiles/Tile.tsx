import type { BonusTileId, TileId } from '@/rules';
import { tileUrl } from '@/lib/art';

interface Props {
  id?: TileId | BonusTileId;
  /** A face-down tile: the jade back, as in a concealed gang */
  faceDown?: boolean;
  className?: string;
}

/** One mahjong tile, drawn from the rendered tile art. Decorative: the button around it carries the name. */
export function Tile({ id, faceDown = false, className = '' }: Props) {
  if (faceDown || !id) return <span className={`tile tile-back ${className}`} aria-hidden="true" />;
  return (
    <span className={`tile ${className}`} aria-hidden="true">
      <img src={tileUrl(id)} alt="" draggable={false} decoding="async" />
    </span>
  );
}
