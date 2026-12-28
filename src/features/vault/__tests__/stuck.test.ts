import { isStuck } from '../model';

test('a scan that never finished can be tried again; one that just started is left alone', () => {
  const now = Date.parse('2027-03-01T12:00:00Z');
  expect(isStuck({ status: 'processing', created_at: '2027-03-01T11:59:00Z' }, now)).toBe(false);
  expect(isStuck({ status: 'processing', created_at: '2027-03-01T11:50:00Z' }, now)).toBe(true);
  expect(isStuck({ status: 'failed', created_at: '2027-03-01T11:59:59Z' }, now)).toBe(true);
  expect(isStuck({ status: 'ready', created_at: '2026-01-01T00:00:00Z' }, now)).toBe(false);
});
