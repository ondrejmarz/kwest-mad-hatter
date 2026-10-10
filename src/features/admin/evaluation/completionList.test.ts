import { describe, expect, it } from 'vitest';

import { PlayerId, TaskId } from '../../../domain/ids';
import type { Player } from '../../../domain/types';

import { completionList } from './completionList';

const player = (name: string, taskId: string | null, partners: readonly string[] = []): Player => ({
  id: PlayerId(name),
  name,
  coins: 100,
  status: 'approved',
  ownerUids: [],
  needsPick: taskId === null,
  activeTask:
    taskId === null
      ? null
      : {
          taskId: TaskId(taskId),
          name: { cs: taskId, en: '', de: '' },
          description: { cs: '', en: '', de: '' },
          difficulty: 1,
          coinReward: 100,
          partnerIds: partners.map((partner) => PlayerId(partner)),
          partnerNames: [...partners],
        },
});

const names = (list: ReturnType<typeof completionList>) => ({
  units: list.units.map((unit) => unit.map((member) => member.name)),
  withoutTask: list.withoutTask.map((member) => member.name),
});

describe('completionList', () => {
  it('puts partners side by side where the first of them stands, and those without a task last', () => {
    const list = completionList([
      player('Adam', 'p4', ['Eva']),
      player('Bára', null),
      player('Cyril', 's1'),
      player('David', 'g1', ['Filip', 'Gita']),
      player('Eva', 'p4', ['Adam']),
      player('Filip', 'g1', ['David', 'Gita']),
      player('Gita', 'g1', ['David', 'Filip']),
      player('Hana', null),
    ]);
    expect(names(list)).toEqual({
      units: [['Adam', 'Eva'], ['Cyril'], ['David', 'Filip', 'Gita']],
      withoutTask: ['Bára', 'Hana'],
    });
  });

  it('leaves out a partner who no longer holds the same task, or is not listed', () => {
    const list = completionList([player('Adam', 'p4', ['Eva', 'Zuzana']), player('Eva', 's2')]);
    expect(names(list)).toEqual({ units: [['Adam'], ['Eva']], withoutTask: [] });
  });
});
