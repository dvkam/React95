describe('styled CJS/ESM interop', () => {
  afterEach(() => {
    vi.resetModules();
    vi.doUnmock('styled-components');
  });

  it('returns the styled function directly when default export is a function', async () => {
    const fakeStyled = Object.assign(() => null, { a: () => null });
    vi.doMock('styled-components', () => ({ default: fakeStyled }));

    const { default: styled } = await import('./styled');
    expect(styled).toBe(fakeStyled);
    expect(typeof styled.a).toBe('function');
  });

  it('unwraps nested default export from CommonJS interop objects', async () => {
    const fakeStyled = Object.assign(() => null, { a: () => null });
    vi.doMock('styled-components', () => ({
      default: { default: fakeStyled }
    }));

    const { default: styled } = await import('./styled');
    expect(styled).toBe(fakeStyled);
    expect(typeof styled.a).toBe('function');
  });
});
