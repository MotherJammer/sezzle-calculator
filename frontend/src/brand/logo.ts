export interface Logo {
  light: string;
  dark: string;
  /** The only file has light lettering, so the light theme shows the name in black. */
  onlyLightLettering: boolean;
}

/** Chooses the files described in README.md. */
export function findLogo(files: Record<string, string>): Logo | undefined {
  const light = files['./logo.svg'] ?? files['./logo.png'];
  const dark = files['./logo-dark.svg'] ?? files['./logo-dark.png'];
  const any = light ?? dark;
  return any ? { light: light ?? any, dark: dark ?? any, onlyLightLettering: !light } : undefined;
}

// Resolved when the app is built, so a missing file never causes a request or a broken image.
export const logo = findLogo(
  import.meta.glob<string>(['./logo.{svg,png}', './logo-dark.{svg,png}'], {
    eager: true,
    query: '?url',
    import: 'default',
  }),
);
