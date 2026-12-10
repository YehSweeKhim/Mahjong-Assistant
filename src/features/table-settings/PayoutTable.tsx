import { discardShares, MIN_TAI, stakesAt, type TableSettings } from '@/rules';
import { formatStake, stakesLabel } from '@/lib/money';
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';

interface Props {
  settings: TableSettings;
}

/**
 * "What you pay the winner": one row per tai, one column per way the hand can end, each cell what
 * *you* hand over. Sits inside Stakes so a change of stakes or tai limit shows its effect right there.
 * The columns lead with what happened and name the table's word for it underneath (zi mo, shooter).
 */
export function PayoutTable({ settings }: Props) {
  const shooterPaysAll = settings.houseRules.shooterPay;
  const rows = Array.from({ length: settings.maxTai - MIN_TAI + 1 }, (_, i) => MIN_TAI + i);
  const stakes = stakesLabel(settings);

  const head =
    'align-bottom text-[12.5px] leading-[1.25] font-bold whitespace-normal text-balance [&>span]:block [&>span]:text-[11.5px] [&>span]:font-medium [&>span]:text-subtle-foreground';
  const key = 'text-destructive';
  return (
    <div className="mt-4 rounded-card bg-muted px-3.5 pt-3.5 pb-1 max-phone:px-2.5 max-phone:pt-3 max-phone:pb-0.5">
      <h3 className="font-display text-[16px] font-bold tracking-[-0.01em]">What you pay the winner</h3>
      <p className="mt-1 text-[13px] leading-[1.45] text-muted-foreground">
        {shooterPaysAll
          ? 'Whoever throws the winning tile pays for everyone, so the other two pay nothing.'
          : 'Everyone pays, but whoever threw the winning tile pays more.'}
      </p>
      <Table className="mt-2">
        <TableCaption>
          What you pay at {stakes}, 1 to {settings.maxTai} tai
        </TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead scope="col" className={head}>
              Tai
            </TableHead>
            <TableHead scope="col" className={head}>
              Winner drew it{' '}
              <span>
                Zi mo (<span className="zh-level">自摸</span>), each pays
              </span>
            </TableHead>
            <TableHead scope="col" className={cn(head, key)}>
              You threw it <span>{shooterPaysAll ? 'Shooter, pays for all 3' : 'Shooter pays'}</span>
            </TableHead>
            {!shooterPaysAll && (
              <TableHead scope="col" className={head}>
                Someone else threw it <span>You pay</span>
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((tai) => {
            const step = stakesAt(tai, settings);
            const discard = discardShares(step, settings.houseRules);
            const atLimit = tai === settings.maxTai;
            const figure = cn('text-[15px] font-bold', !shooterPaysAll && 'max-phone:text-[14px]');
            return (
              <TableRow key={tai}>
                <TableHead scope="row" className="font-display text-[15px] font-extrabold">
                  {atLimit ? (
                    <>
                      {`${tai} `}
                      <span className="font-ui text-[11.5px] font-semibold text-subtle-foreground">and up</span>
                    </>
                  ) : (
                    tai
                  )}
                </TableHead>
                <TableCell className={figure}>{formatStake(step.s)}</TableCell>
                <TableCell className={cn(figure, key, 'font-display font-extrabold')}>{formatStake(discard.shooter)}</TableCell>
                {!shooterPaysAll && <TableCell className={figure}>{formatStake(discard.otherPlayers)}</TableCell>}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
