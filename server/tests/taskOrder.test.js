const { computeColumnRebalance } = require('../src/services/taskOrderService');

describe('computeColumnRebalance', () => {
  test('reorders tasks within the same column without duplicate indices', () => {
    const sourceTasks = [
      { id: 't1', status: 'Pending', order: 0 },
      { id: 't2', status: 'Pending', order: 1 },
      { id: 't3', status: 'Pending', order: 2 },
    ];

    const { updates, finalOrder } = computeColumnRebalance({
      sourceTasks,
      destTasks: sourceTasks,
      movedTaskId: 't1',
      fromStatus: 'Pending',
      toStatus: 'Pending',
      targetOrder: 2,
    });

    expect(finalOrder).toBe(2);
    const map = new Map(sourceTasks.map((t) => [t.id, t.order]));
    for (const u of updates) map.set(u.id, u.order);

    expect(map.get('t2')).toBe(0);
    expect(map.get('t3')).toBe(1);
    expect(map.get('t1')).toBe(2);
    expect(new Set(map.values()).size).toBe(3);
  });

  test('moves task across columns and compacts both source and destination orders', () => {
    const sourceTasks = [
      { id: 'p1', status: 'Pending', order: 0 },
      { id: 'p2', status: 'Pending', order: 1 },
    ];
    const destTasks = [
      { id: 'd1', status: 'Processing', order: 0 },
      { id: 'd2', status: 'Processing', order: 1 },
    ];

    const { updates, finalOrder } = computeColumnRebalance({
      sourceTasks,
      destTasks,
      movedTaskId: 'p1',
      fromStatus: 'Pending',
      toStatus: 'Processing',
      targetOrder: 1,
    });

    expect(finalOrder).toBe(1);
    expect(updates).toEqual(
      expect.arrayContaining([
        { id: 'p2', status: 'Pending', order: 0 },
        { id: 'p1', status: 'Processing', order: 1 },
        { id: 'd2', status: 'Processing', order: 2 },
      ])
    );
    expect(updates).toHaveLength(3);
  });

  test('clamps out-of-range targetOrder gracefully', () => {
    const sourceTasks = [{ id: 'p1', status: 'Pending', order: 0 }];
    const destTasks = [{ id: 'd1', status: 'Done', order: 0 }];

    const { finalOrder } = computeColumnRebalance({
      sourceTasks,
      destTasks,
      movedTaskId: 'p1',
      fromStatus: 'Pending',
      toStatus: 'Done',
      targetOrder: 99,
    });

    expect(finalOrder).toBe(1);
  });
});
