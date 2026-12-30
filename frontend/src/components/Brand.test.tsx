import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { findLogo } from '../brand/logo';
import { initialState, reducer } from '../calculator/reducer';
import { Brand } from './Brand';

describe('findLogo', () => {
  it.each([
    [{}, undefined],
    [{ './logo.svg': 'l', './logo-dark.png': 'd' }, { light: 'l', dark: 'd', onlyLightLettering: false }],
    [{ './logo.png': 'l' }, { light: 'l', dark: 'l', onlyLightLettering: false }],
    [{ './logo-dark.png': 'd' }, { light: 'd', dark: 'd', onlyLightLettering: true }],
  ])('%o gives %o', (files, logo) => {
    expect(findLogo(files)).toEqual(logo);
  });
});

describe('Brand', () => {
  it('shows the title, and no image, without a logo', () => {
    render(<Brand logo={undefined} state={initialState} />);
    expect(screen.getByText('Calculator')).not.toHaveClass('visually-hidden');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('shows the logo, with a text alternative and a version for the dark theme', () => {
    const logo = { light: '/l.svg', dark: '/d.svg', onlyLightLettering: false };
    const { container, rerender } = render(<Brand logo={logo} state={initialState} />);
    expect(screen.getByRole('img', { name: 'Sezzle' })).toHaveAttribute('src', '/l.svg');
    expect(container.querySelector('source')).toHaveAttribute('srcset', '/d.svg');
    expect(container.querySelector('source')).toHaveAttribute('media', '(prefers-color-scheme: dark)');
    expect(screen.getByRole('heading')).toHaveAccessibleName('Sezzle Calculator');
    expect(screen.getByText('Calculator')).toHaveClass('visually-hidden');

    expect(container.querySelectorAll('img')).toHaveLength(1);
    expect(container.querySelector('.black-name')).toBeNull();
    rerender(<Brand logo={{ ...logo, onlyLightLettering: true }} state={initialState} />);
    // Still one image for screen readers: the second copy is decorative.
    expect(screen.getByRole('img')).toHaveAccessibleName('Sezzle');
    expect(container.querySelector('.black-name > img.name')).toHaveAttribute('src', '/l.svg');
  });

  it('makes way for messages, and comes back', () => {
    const busy = reducer(initialState, { type: 'pressed', key: 'sqrt' });
    const failed = reducer(busy, { type: 'failed', message: 'Oops.', retryable: false });
    const { rerender } = render(<Brand logo={undefined} state={busy} />);
    const heading = screen.getByRole('heading');
    expect(heading).toHaveClass('away-if-slow');
    rerender(<Brand logo={undefined} state={failed} />);
    expect(heading).toHaveClass('away');
    rerender(<Brand logo={undefined} state={initialState} />);
    expect(heading.className).toBe('brand');
  });
});
