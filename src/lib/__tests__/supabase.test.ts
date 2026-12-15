test('loading the client without env vars does not crash the app', () => {
  const saved = { ...process.env };
  delete process.env.EXPO_PUBLIC_SUPABASE_URL;
  delete process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  jest.isolateModules(() => {
    expect(() => require('../supabase')).not.toThrow();
    expect(require('../supabase').supabaseConfigured).toBe(false);
  });
  process.env = saved;
});
