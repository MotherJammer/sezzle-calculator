import type { Logo } from '../brand/logo';
import type { State } from '../calculator/reducer';

interface Props {
  logo: Logo | undefined;
  state: State;
}

/** The page heading: the logo, or the title without one. It makes way for messages, which use the same space. */
export function Brand({ logo, state: { error, request } }: Props) {
  const away = error ? ' away' : request ? ' away-if-slow' : '';
  return (
    <h1 className={`brand${away}`}>
      {logo && (
        <span className={logo.onlyLightLettering ? 'logo black-name' : 'logo'}>
          <picture>
            <source srcSet={logo.dark} media="(prefers-color-scheme: dark)" />
            <img src={logo.light} alt="Sezzle" />
          </picture>
          {/* The same file again: in the light theme each copy shows one part, and this one is black. */}
          {logo.onlyLightLettering && <img src={logo.light} alt="" className="name" />}
        </span>
      )}{' '}
      <span className={logo && 'visually-hidden'}>Calculator</span>
    </h1>
  );
}
