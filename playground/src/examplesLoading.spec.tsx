import { act, fireEvent, render, screen } from '@testing-library/react';

import { App } from './App';
import { focusMainFallback } from './components/focus';

vi.mock('./views/ExamplesView', () => {
  throw new Error('Failed to download the examples');
});

it('keeps focus and navigation available when the examples fail to load', async () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: 'Examples' }));

  expect(screen.getByText('Loading examples...')).toBeInTheDocument();
  const heading = screen.getByRole('heading', { name: 'Working examples' });
  focusMainFallback();
  expect(heading).toHaveFocus();

  await act(async () => {
    await vi.dynamicImportSettled();
  });
  expect(screen.getByRole('alert')).toHaveTextContent('Could not load');
  expect(heading).toHaveFocus();

  fireEvent.click(screen.getByRole('button', { name: 'Docs' }));
  expect(
    await screen.findByRole('heading', { name: 'Docs and setup' })
  ).toBeVisible();
});
