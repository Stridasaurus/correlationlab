import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import App from '../App';
import returns from '../../public/data/returns.json';
import prices from '../../public/data/prices.json';
import correlation from '../../public/data/correlation.json';

vi.mock('../components/ReturnsChart', () => ({ default: () => null }));
vi.mock('../components/PortfolioChart', () => ({ default: () => null }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('loads and reloads Diversified Core without live endpoints and hides invalid empty stats', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  const fetchData = vi.fn(async (url: string) => {
    if (url.endsWith('/data/returns.json')) return Response.json(returns);
    if (url.endsWith('/data/prices.json')) return Response.json(prices);
    if (url.endsWith('/data/correlation.json')) return Response.json(correlation);
    throw new Error('Unexpected live request: ' + url);
  });
  vi.stubGlobal('fetch', fetchData);
  history.replaceState(null, '', '/correlationlab/');
  const { container, unmount } = render(<App />);
  const holdings = await screen.findByRole('heading', { name: 'Holdings' });
  const card = within(holdings.parentElement!.parentElement!);
  for (const ticker of ['SPY', 'BND', 'GLD', 'VWO']) expect(await card.findByText(ticker)).toBeVisible();
  expect(card.getByText(/synthetic example data/)).toBeVisible();
  expect(fetchData).toHaveBeenCalledTimes(3);
  expect(container.textContent).not.toMatch(/NaN|Infinity|undefined/);

  fireEvent.click(card.getByRole('button', { name: 'Clear all' }));
  expect(screen.getByText(/needed for pairwise statistics/)).toBeVisible();
  expect(container.textContent).not.toMatch(/NaN|Infinity|undefined/);
  fireEvent.click(card.getByRole('button', { name: 'Diversified Core' }));
  await waitFor(() => expect(card.getByText('SPY')).toBeVisible());
  expect(fetchData).toHaveBeenCalledTimes(3);
  expect(location.hash).not.toBe('');

  unmount();
  render(<App />);
  await screen.findByText(/synthetic example data/);
  expect(fetchData).toHaveBeenCalledTimes(6);
});
